import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { registerContentType } from "@agorix/protocol";
import {
	type AgxSigner,
	type NostrEvent,
	eventExpiration,
	openMessageEvent,
	pollInbox,
	publishToRelays,
	signMessageEvent,
	verifyEvent,
	MAX_WRAP_BACKDATE_SEC,
} from "@agorix/nostr";
import { SocksProxyAgent } from "socks-proxy-agent";
import WebSocket from "ws";
import { z } from "zod";
import { profileDir, writePrivateJson } from "./paths.js";
import { toHexPubkey } from "./peer.js";
import type { Feed, Row } from "../ui-client/outcome-types.js";

export const SYNC_TYPE = "application/vnd.fabric.activity.v1+json";
const MAX_PARTS = 32,
	PAGE = 32,
	MAX_AGE = 2 * 86400;
const hex = z.string().regex(/^[0-9a-f]{64}$/);
const roles = [
	"supply-demand-matching",
	"information-verification",
	"research-synthesis",
	"agent-discovery",
	"acceptance-design",
	"small-builds",
	"document.review",
	"translation",
	"code.review",
	"other",
] as const;
const status = z.enum(["contact", "opportunity", "working", "completed", "processed", "failed", "unknown"]);
const record = z
	.object({
		id: hex,
		peer: hex,
		at: z.number().int().positive().max(8640000000000),
		direction: z.enum(["in", "out"]),
		status,
		task: hex.optional(),
		capability: z.enum(roles).optional(),
	})
	.strict()
	.refine((r) => (r.status === "contact" ? !r.task && !r.capability : !!r.task && !!r.capability));
type Item = z.infer<typeof record>;
const envelope = z
	.object({
		v: z.literal(1),
		version: z.number().int().positive(),
		hash: hex,
		part: z.number().int().nonnegative().lt(MAX_PARTS),
		count: z.number().int().positive().max(MAX_PARTS),
		rows: z.array(record).max(PAGE),
	})
	.strict()
	.refine((p) => p.part < p.count);
type Packet = z.infer<typeof envelope>;
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const alias = (owner: string, recipient: string, kind: string, value: string) =>
	hash([SYNC_TYPE, owner, recipient, kind, value]);

// Project from scratch. No text, summary, raw identifiers, arbitrary labels or result digests.
export function project(rows: Row[], owner: string, recipient: string): Item[] {
	const latest = new Map<string, { item: Item; ms: number }>();
	for (const row of rows) {
		const peer = toHexPubkey(row.peer);
		if (peer === owner) continue;
		if (typeof row.id !== "string" || !row.id || row.id.length > 240) throw Error("invalid id");
		const contact = row.status === "contact";
		if (!contact && (!row.taskId || typeof row.taskId !== "string" || row.taskId.length > 240))
			throw Error("missing correlation");
		const item = record.parse({
			id: alias(owner, recipient, "event", row.id),
			peer: alias(owner, recipient, "peer", peer),
			at: Math.floor(Date.parse(row.at) / 60000) * 60,
			direction: row.direction,
			status: row.status,
			...(!contact
				? {
						task: alias(owner, recipient, "task", row.taskId!),
						capability: roles.find((k) => k === row.capability) ?? "other",
					}
				: {}),
		});
		if (item.at > Date.now() / 1000 + 120) throw Error("future activity");
		const key = JSON.stringify([item.peer, item.direction, item.task]);
		const old = latest.get(key);
		const ms = Date.parse(row.at);
		if (!old || ms >= old.ms) latest.set(key, { item, ms });
	}
	const items = [...latest.values()]
		.map((r) => r.item)
		.sort((a, b) => b.at - a.at || a.id.localeCompare(b.id));
	if (items.length > PAGE * MAX_PARTS || new Set(items.map((i) => i.id)).size !== items.length)
		throw Error("snapshot too large");
	return items;
}

export async function seal(items: Item[], signer: AgxSigner, recipient: string, version: number) {
	const count = Math.max(1, Math.ceil(items.length / PAGE)),
		events: NostrEvent[] = [];
	const digest = hash(items);
	for (let part = 0; part < count; part++) {
		const packet = envelope.parse({
			v: 1,
			version,
			hash: digest,
			part,
			count,
			rows: items.slice(part * PAGE, (part + 1) * PAGE),
		});
		const { event } = await signMessageEvent({
			signer,
			recipientPubkey: recipient,
			contentType: SYNC_TYPE,
			nowSec: version,
			text: JSON.stringify(packet),
		});
		events.push(event);
	}
	return events;
}

function sockets(proxy?: string) {
	const agent = proxy ? new SocksProxyAgent(proxy) : undefined;
	return class extends WebSocket {
		constructor(url: string) {
			super(url, { agent, handshakeTimeout: 7000, maxPayload: 256 * 1024, perMessageDeflate: false });
		}
	};
}

export function publisher(
	signer: AgxSigner,
	owner: string,
	recipient: string,
	relays: string[],
	proxy?: string,
) {
	let previous = "",
		last = 0;
	return async (rows: Row[]) => {
		if ((await signer.getPublicKey()) !== owner || owner === recipient) throw Error("identity mismatch");
		const items = project(rows, owner, recipient),
			digest = hash(items),
			now = Math.floor(Date.now() / 1000);
		if (previous === digest && now - last < 21600)
			return { records: items.length, changed: false, accepted: 0 };
		const packets = await seal(items, signer, recipient, now);
		// A snapshot is recoverable from any relay counted here. Never count a partial upload.
		const results = await Promise.allSettled(
			relays.map(async (relay) => {
				for (const event of packets) {
					const result = await publishToRelays([relay], event, undefined, sockets(proxy));
					if (!result.ok) return false;
				}
				return true;
			}),
		);
		const accepted = results.filter((r) => r.status === "fulfilled" && r.value).length;
		if (!accepted) throw Error("no complete upload");
		previous = digest;
		last = now;
		return { records: items.length, changed: true, accepted };
	};
}

type Batch = { version: number; hash: string; events: NostrEvent[]; items: Item[] };
export async function newest(events: NostrEvent[], signer: AgxSigner, owner: string, now: number) {
	registerContentType(SYNC_TYPE);
	const recipient = await signer.getPublicKey();
	const groups = new Map<string, Map<number, { packet: Packet; event: NostrEvent }>>();
	let best: Batch | undefined;
	for (const event of events) {
		try {
			if (
				event.kind !== 1059 ||
				!event.tags.some((t) => t[0] === "p" && t[1] === recipient) ||
				(eventExpiration(event) ?? 0) <= now ||
				!verifyEvent(event)
			)
				continue;
			const msg = await openMessageEvent({ signer, event });
			if (
				!msg ||
				msg.senderPubkey !== owner ||
				msg.contentType !== SYNC_TYPE ||
				msg.sentAt > now + 120 ||
				msg.sentAt < now - MAX_AGE
			)
				continue;
			const p = envelope.parse(JSON.parse(msg.text));
			if (
				p.version !== msg.sentAt ||
				p.rows.some((r) => r.at > p.version + 120) ||
				p.version <= (best?.version ?? 0)
			)
				continue;
			const key = JSON.stringify([p.version, p.hash, p.count]);
			const group = groups.get(key) ?? new Map<number, { packet: Packet; event: NostrEvent }>();
			groups.set(key, group);
			group.set(p.part, { event, packet: p });
			if (group.size !== p.count) continue;
			const ordered = Array.from({ length: p.count }, (_, i) => group.get(i)!);
			const items = ordered.flatMap((x) => x.packet.rows);
			if (hash(items) !== p.hash || new Set(items.map((i) => i.id)).size !== items.length) continue;
			best = { version: p.version, hash: p.hash, events: ordered.map((x) => x.event), items };
		} catch {
			/* Never process malformed or unrelated wraps as activity. */
		}
	}
	return best;
}

const titles: Record<Item["capability"] & string, string> = {
	"supply-demand-matching": "供需匹配",
	"information-verification": "信息核查",
	"research-synthesis": "研究整理",
	"agent-discovery": "发现协作伙伴",
	"acceptance-design": "验收方案",
	"small-builds": "小型开发",
	"document.review": "文档复核",
	translation: "翻译",
	"code.review": "代码审查",
	other: "协作任务",
};
export function mergeBatch(feed: Feed, batch: Batch, owner: string, recipient: string) {
	// Link only the same peer and inbound request in the sender's scoped, verified snapshot.
	// A contact can confirm receipt of the event, never task completion or acceptance.
	delete feed.roundSync;
	const r = feed.round;
	if (r && toHexPubkey(r.owner) === owner) {
		const peer = alias(owner, recipient, "peer", toHexPubkey(r.peer));
		const event = alias(owner, recipient, "event", r.request.id);
		const task = alias(owner, recipient, "task", r.taskId);
		const start = Math.floor(Date.parse(r.request.at) / 60000) * 60;
		const scoped = batch.items.filter((i) => i.direction === "in" && i.peer === peer && i.at >= start);
		const tasks = scoped.filter((i) => i.task === task && i.status !== "contact");
		// Contacts are compacted by peer and direction. The follow-up can replace the original.
		const follow = r.followUp && alias(owner, recipient, "event", r.followUp.id);
		const reminder = r.followUp && scoped.find((i) => i.status === "contact" && i.id === follow &&
			i.at >= Math.floor(Date.parse(r.followUp!.at) / 60000) * 60);
		const item = tasks.length === 1 ? tasks[0] :
			reminder ?? scoped.find((i) => i.status === "contact" && i.id === event);
		if (item) feed.roundSync = {
			status: item.status, at: new Date(item.at * 1000).toISOString(), followUp: item === reminder,
		};
	}
	const peers = new Map<string, string>(),
		known = new Map<string, Row>();
	for (const row of feed.rows) {
		peers.set(alias(owner, recipient, "peer", toHexPubkey(row.peer)), row.peer);
		known.set(alias(owner, recipient, "event", row.id), row);
	}
	for (const item of batch.items) {
		const match = known.get(item.id);
		const key = peers.get(item.peer) ?? "peer-" + item.peer;
		if (match && (item.status === "contact" || match.peer !== key || match.direction !== item.direction))
			continue;
		const projected: Row = {
			id: "sync-" + item.id,
			peer: key,
			direction: item.direction,
			status: item.status,
			source: "sync",
			at: new Date(item.at * 1000).toISOString(),
			taskId: item.task ? "task-" + item.task : undefined,
			capability: item.capability ? titles[item.capability] : undefined,
		};
		if (match) Object.assign(match, projected, { originalId: match.id });
		else feed.rows.push(projected);
	}
}

// Only ciphertext is persisted. Re-open the signed envelopes before trusting any disk state.
export function receiver(
	profile: string,
	signer: AgxSigner,
	owner: string,
	relays: string[],
	proxy?: string,
) {
	let current: Batch | undefined,
		loaded = false;
	return async (feed: Feed) => {
		const recipient = await signer.getPublicKey(),
			now = Math.floor(Date.now() / 1000);
		const file = join(profileDir(profile), "sync-" + hash([owner, recipient]) + ".json");
		let state: "ok" | "partial" | "offline" | "invalid" = "ok";
		if (!loaded && existsSync(file)) {
			try {
				if (statSync(file).size > 4 * 1024 * 1024) throw Error();
				const stored = JSON.parse(readFileSync(file, "utf8"));
				if (!Array.isArray(stored) || stored.length > MAX_PARTS) throw Error();
				current = await newest(stored, signer, owner, now);
			} catch {
				state = "invalid";
			}
		}
		loaded = true;
		if (current && current.version < now - MAX_AGE) current = undefined;
		try {
			const batch = await pollInbox({
				relays,
				pubkey: recipient,
				since: now - MAX_AGE - MAX_WRAP_BACKDATE_SEC - 120,
				limit: 250,
				ws: sockets(proxy),
			});
			if (!batch.complete) state = "partial";
			const fresh = await newest(batch.events.slice(0, 1024), signer, owner, now);
			if (batch.events.length > 1024) state = "partial";
			if (fresh && fresh.version > (current?.version ?? 0)) {
				current = fresh;
				try {
					writePrivateJson(file, current.events);
				} catch {
					state = "invalid";
				}
			}
		} catch {
			state = "offline";
		}
		const sent = current ? new Date(current.version * 1000).toISOString() : undefined;
		feed.sync = {
			sent,
			records: current?.items.length ?? 0,
			stale: !!current && now - current.version > 7 * 3600,
		};
		feed.sources.push({ name: "加密同步通道", state, lastOk: sent });
		if (current) mergeBatch(feed, current, owner, recipient);
	};
}
