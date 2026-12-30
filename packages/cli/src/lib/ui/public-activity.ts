import { verifyEvent, type Event } from "nostr-tools";
import { SocksProxyAgent } from "socks-proxy-agent";
import WebSocket from "ws";
import { randomUUID } from "node:crypto";
import { toDisplayNpub } from "../peer.js";
import type { Feed, Row } from "../../ui-client/outcome-types.js";

const limit = 1000;
const hex = /^[a-f0-9]{64}$/;
type Evidence = Row | { id: string; wrapped: true };

// A relay can ignore our filter. Check scope and signature before keeping metadata.
// A gift wrap has an ephemeral author. It can never establish a relationship here.
export function evidence(e: Event, owner: string): Evidence | null {
	try {
		if (
			!Number.isSafeInteger(e.created_at) ||
			e.created_at <= 0 ||
			e.created_at > Date.now() / 1000 + 120 ||
			!hex.test(e.id) ||
			!hex.test(e.pubkey) ||
			!e.content ||
			![4, 1059].includes(e.kind)
		)
			return null;
		const targets = e.tags.filter((t) => t[0] === "p");
		const to = targets[0]?.[1];
		if (targets.length !== 1 || !hex.test(to) || to === e.pubkey || !verifyEvent(e)) return null;
		if (e.kind === 1059) return to === owner ? { id: e.id, wrapped: true } : null;
		const sent = e.pubkey === owner;
		if (!sent && to !== owner) return null;
		return {
			id: e.id,
			at: new Date(e.created_at * 1000).toISOString(),
			peer: toDisplayNpub(sent ? to : e.pubkey),
			direction: sent ? "out" : "in",
			source: "nostr",
			status: "contact",
		};
	} catch {
		return null;
	}
}

export function readRelay(
	relay: string,
	owner: string,
	proxy?: string,
	since?: number,
): Promise<{ events: Evidence[]; complete: boolean }> {
	return new Promise((resolve) => {
		const sub = randomUUID(),
			events: Evidence[] = [];
		let socket: WebSocket,
			ended = false,
			seen = 0,
			bytes = 0;
		function finish(complete = false) {
			if (ended) return;
			ended = true;
			clearTimeout(timer);
			socket?.terminate();
			resolve({ events, complete });
		}
		const timer = setTimeout(() => finish(), 12500);
		try {
			socket = new WebSocket(relay, {
				agent: proxy ? new SocksProxyAgent(proxy) : undefined,
				maxPayload: 256 * 1024,
				handshakeTimeout: 8000,
				perMessageDeflate: false,
			});
			socket.on("error", () => finish()).once("close", () => finish());
			socket.once("open", () =>
				socket.send(
					JSON.stringify([
						"REQ",
						sub,
						{ kinds: [4], authors: [owner], limit, since },
						{ kinds: [4], "#p": [owner], limit, since },
						{ kinds: [1059], "#p": [owner], limit },
					]),
				),
			);
			socket.on("message", (raw) => {
				if (ended) return;
				const body = raw.toString();
				if ((bytes += Buffer.byteLength(body)) > 16 * 1024 * 1024) return finish();
				try {
					const [op, id, e] = JSON.parse(body);
					if (id !== sub) return;
					if (op === "EOSE") return finish(true);
					if (op === "CLOSED") return finish();
					if (op === "EVENT") {
						if (++seen > limit * 3) return finish();
						const record = evidence(e, owner);
						if (record) events.push(record);
					}
				} catch {
					/* malformed frame */
				}
			});
		} catch {
			finish();
		}
	});
}

export function watchActivity(owner: string, relays: string[], proxy?: string) {
	let lastBackfill = 0;
	const cache = new Map<string, { events: Evidence[]; at: string }>();
	return async (feed: Feed) => {
		const started = new Date();
		// Backfill on first read and periodically, otherwise overlap the last five minutes.
		const full = started.getTime() - lastBackfill > 15 * 60_000;
		if (full) lastBackfill = started.getTime();
		const batches = await Promise.all(
			relays.map((url) => {
				const prev = cache.get(url);
				return readRelay(
					url,
					owner,
					proxy,
					full || !prev ? undefined : Math.floor(Date.parse(prev.at) / 1000) - 300,
				);
			}),
		);
		const known = new Map<string, Row>(),
			wraps = new Set<string>();
		for (const [i, batch] of batches.entries()) {
			const relay = relays[i],
				name = new URL(relay).host;
			if (batch.complete) {
				const combined = new Map<string, Evidence>();
				const older = full ? [] : (cache.get(relay)?.events ?? []);
				for (const event of [...batch.events, ...older])
					if (!combined.has(event.id) && combined.size < limit * 3) combined.set(event.id, event);
				cache.set(relay, { at: started.toISOString(), events: [...combined.values()] });
			}
			const saved = cache.get(relay);
			feed.sources.push({
				name,
				state: batch.complete ? "ok" : batch.events.length ? "partial" : "offline",
				lastOk: saved?.at,
			});
			for (const e of [...(saved?.events ?? []), ...(!batch.complete ? batch.events : [])]) {
				if ("wrapped" in e) {
					wraps.add(e.id);
					continue;
				}
				const row = known.get(e.id) ?? { ...e, relays: [] };
				if (!row.relays!.includes(name)) row.relays!.push(name);
				known.set(e.id, row);
			}
		}
		feed.wrapped = wraps.size;
		feed.rows.push(...known.values());
	};
}
