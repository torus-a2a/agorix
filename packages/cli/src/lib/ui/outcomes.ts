import { readRound } from "./round.js";
import { parseTaskEnvelope, TASK_CONTENT_TYPE, type AgxIncomingMessage } from "@alienet/protocol";
import type { Feed, Row, Snapshot } from "../../ui-client/outcome-types.js";
import { getProfile, type Profile } from "../config.js";
import type { Identity } from "../identity.js";
import { usageError } from "../errors.js";
import { profileDir } from "../paths.js";
import { toHexPubkey, toDisplayNpub } from "../peer.js";
import { MessageStore } from "../store/message-store.js";
import { createTransport } from "../transport.js";
import { exportedRows, journal } from "../outcome-log.js";
import { receiver, SYNC_TYPE } from "../outcome-sync.js";
import { watchActivity } from "./public-activity.js";
import { scanForSecrets } from "./secrets-scan.js";
import { neutralizeControls } from "../inbound-lines.js";

export interface OutcomeOptions {
	outcomes?: boolean;
	receiveSync?: boolean;
	roundFile?: string;
	watch?: string;
	watchRelay?: string[];
	watchProxy?: string;
	activityFile?: string;
}
function empty(name: string, owner: string): Feed {
	return { name, owner: toDisplayNpub(owner), rows: [], sources: [], held: 0, wrapped: 0 };
}

export function incoming(messages: AgxIncomingMessage[], allow: Set<string>): Row[] {
	const requests = new Map<string, Row>(),
		cancelled = new Set<string>(),
		rows: Row[] = [];
	for (const m of messages) {
		if (!allow.has(m.from) || m.contentType === SYNC_TYPE) continue;
		const row: Row = {
			source: "poll",
			direction: "in",
			peer: toDisplayNpub(m.from),
			id: m.eventId,
			at: new Date(m.createdAt * 1000).toISOString(),
			status: "contact",
		};
		const t = m.contentType === TASK_CONTENT_TYPE ? parseTaskEnvelope(m.text) : null;
		if (t?.t === "cancel") cancelled.add(JSON.stringify([m.from, t.taskId]));
		if (t?.t === "req" && !scanForSecrets(t.capability + " " + t.taskId).length) {
			requests.set(JSON.stringify([m.from, t.taskId]), {
				...row,
				taskId: neutralizeControls(t.taskId),
				capability: neutralizeControls(t.capability),
				status: "opportunity",
			});
		} else rows.push(row);
	}
	for (const [id, row] of requests) if (!cancelled.has(id)) rows.push(row);
	return rows;
}

// A reported delivery is a task state, never inferred from contact frequency.
// One event can appear on several relays and in a local/exported record.
export function consolidate(rows: Row[]) {
	const seen = new Map<string, Row>(),
		tasks = new Map<string, Row>();
	for (const row of rows.sort((a, b) => a.at.localeCompare(b.at))) {
		const prev = seen.get(row.id);
		if (prev && (prev.peer !== row.peer || prev.direction !== row.direction)) continue;
		if (!prev || row.status !== "contact" || prev.source === "history")
			seen.set(row.id, { ...row, relays: row.relays ?? prev?.relays });
	}
	const contacts: Row[] = [];
	for (const row of seen.values()) {
		if (!row.taskId) {
			contacts.push(row);
			continue;
		}
		const key = JSON.stringify([row.peer, row.direction, row.taskId]);
		const old = tasks.get(key);
		if (
			!old ||
			old.status === "opportunity" ||
			old.status === "working" ||
			(row.status !== "opportunity" && row.status !== "working")
		)
			tasks.set(key, row);
	}
	return [...tasks.values(), ...contacts].sort((a, b) => b.at.localeCompare(a.at));
}

export function createOutcomes(
	options: OutcomeOptions & { devStore?: string; compose?: string; drafts?: string },
	profileName: string,
	profile: Profile,
	identity: Identity,
) {
	const { watch, watchProxy, activityFile } = options,
		relays = [...new Set(options.watchRelay ?? [])];
	if (!options.outcomes) {
		if (options.roundFile || options.receiveSync || watch || relays.length || watchProxy || activityFile)
			throw usageError("Use --outcomes with activity options.");
		return;
	}
	if (options.devStore || options.compose || options.drafts)
		throw usageError("Outcomes cannot compose or use a demo store.");
	const owner = watch ? toHexPubkey(watch) : identity.publicKey;
	if (
		(relays.length && !watch) ||
		relays.length > 8 ||
		(watchProxy && !relays.length) ||
		(watch && !activityFile && !relays.length)
	)
		throw usageError("Use --watch with --activity-file or 1–8 explicit --watch-relay URLs.");
	if (
		!relays.every((r) => {
			try {
				const u = new URL(r);
				const local = options.receiveSync && u.protocol === "ws:" && ["127.0.0.1", "[::1]"].includes(u.hostname);
				return (u.protocol === "wss:" || local) && !u.username && !u.password && !u.hash;
			} catch {
				return false;
			}
		})
	)
		throw usageError("Use wss:// relays without credentials.");
	if (watchProxy && !/^socks5h?:\/\/[a-zA-Z0-9.-]+:\d+$/.test(watchProxy))
		throw usageError("Use a socks5h://host:port proxy.");
	if (options.receiveSync && (!watch || !relays.length || owner === identity.publicKey)) {
		throw usageError("Use --receive-sync with a distinct --watch sender and explicit --watch-relay.");
	}
	const receive = options.receiveSync
		? receiver(profileName, identity.signer, owner, relays, watchProxy)
		: undefined;
	const observe = watchActivity(owner, relays, watchProxy);
	let transport: Awaited<ReturnType<typeof createTransport>> | undefined;
	let last: Row[] = [],
		lastOk: string | undefined;
	async function localPull(feed: Feed) {
		const name = "AGX · " + profile.relays.length + " 个中继";
		try {
			const store = new MessageStore(profileDir(profileName));
			const allow = new Set(getProfile(profileName).allow.map((v) => toHexPubkey(v)));
			for (const d of store.listSenderDecisions()) allow.delete(toHexPubkey(d.npub));
			feed.held = store.listHeld().length;
			for (const m of store.listMessages()) {
				if (m.direction === "in" ? !allow.has(toHexPubkey(m.peer)) : m.deliveryStatus !== "sent") continue;
				feed.rows.push({
					id: m.id,
					direction: m.direction,
					peer: m.peer,
					at: m.at,
					status: "contact",
					source: "history",
				});
			}
			feed.sources.push({ name: "本机消息", state: "ok" });
			try {
				feed.rows.push(...journal(profileName));
			} catch {
				feed.sources.push({ name: "任务记录", state: "invalid" });
			}
			last = last.filter((r) => allow.has(toHexPubkey(r.peer)));
			try {
				// Poll only. No dispatcher, spool claim, cursor mutation, publishing or profile lock.
				transport ??= await createTransport(profile, identity, undefined, { profileName });
				const batch = await transport.poll({ since: 0, limit: 250 });
				const fresh = incoming(batch.messages, allow);
				if (batch.complete) {
					last = fresh;
					lastOk = new Date().toISOString();
				} else last = consolidate([...last, ...fresh]).slice(0, 500);
				feed.sources.push({ name, state: batch.complete ? "ok" : "partial", lastOk });
			} catch {
				feed.sources.push({ name, state: "offline", lastOk });
			}
			feed.rows.push(...last);
		} catch {
			feed.sources.push({ name: "本机消息", state: "invalid" });
		}
	}
	async function snapshot(): Promise<Snapshot> {
		const local = empty(profileName, identity.publicKey),
			target = watch ? empty("Nostr", owner) : local;
		await Promise.all([localPull(local), observe(target)]);
		if (activityFile) {
			try {
				const { rows, inbox, name } = exportedRows(activityFile, owner);
				if (watch && name) target.name = name;
				target.inbox = inbox;
				target.rows.push(...rows);
				target.sources.push({ name: "脱敏导出", state: "ok" });
			} catch {
				target.sources.push({ name: "脱敏导出", state: "invalid" });
			}
		}
		if(options.roundFile) {
			try {
				target.round=readRound(options.roundFile,owner);
				target.sources.push({name:"本机协作摘要",state:"ok"});
			}catch{target.sources.push({name:"本机协作摘要",state:"invalid"});}
		}
		if (receive) await receive(target);
		const feeds = target === local ? [local] : [target, local];
		for (const f of feeds) f.rows = consolidate(f.rows.filter((r) => r.peer !== f.owner));
		return { at: new Date().toISOString(), feeds };
	}
	let running: Promise<Snapshot> | undefined;
	return {
		outcomes: () =>
			(running ??= snapshot().finally(() => {
				running = undefined;
			})),
		close: async () => {
			await transport?.stop();
		},
	};
}
