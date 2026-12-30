import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { hexToBytes, publishToRelays } from "@nostr-agx/nostr";
import { getPublicKey, type Event } from "nostr-tools";
import WebSocket from "ws";
import { SocksProxyAgent } from "socks-proxy-agent";
import { resolveProfileName } from "../lib/config.js";
import { usageError } from "../lib/errors.js";
import { loadIdentityFile } from "../lib/identity.js";
import { brief, contactCard, ideas, isReply, makeHello, type Pending } from "../lib/intro.js";
import { json, say } from "../lib/output.js";
import { profileDir, writePrivateJson } from "../lib/paths.js";
import { withHandshakeTimeout, HANDSHAKE_TIMEOUT_MS } from "../lib/transport.js";

// The example client never follows arbitrary URLs supplied by scanned cards.
const supported = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net"];

function viaProxy(proxy: string) {
	return class extends WebSocket {
		constructor(url: string) {
			super(url, {
				agent: new SocksProxyAgent(proxy),
				handshakeTimeout: HANDSHAKE_TIMEOUT_MS,
				perMessageDeflate: false,
			});
		}
	};
}
export function waitForAck(
	p: Pending,
	key: Uint8Array,
	ms: number,
	proxy?: string,
): Promise<Event | undefined> {
	return new Promise((resolve) => {
		const sub = randomUUID();
		const socket = new WebSocket(p.relay, {
			agent: proxy ? new SocksProxyAgent(proxy) : undefined,
			maxPayload: 32768,
			handshakeTimeout: 7000,
			perMessageDeflate: false,
		});
		let count = 0;
		function finish(e?: Event) {
			clearTimeout(timer);
			resolve(e);
			if (socket.readyState < 2) socket.terminate();
		}
		const timer = setTimeout(() => finish(), ms);
		socket.on("error", () => finish()).once("close", () => finish());
		socket.once("open", () =>
			socket.send(
				JSON.stringify([
					"REQ",
					sub,
					{ kinds: [4], authors: [p.peer], "#p": [p.owner], since: p.at - 120, limit: 100 },
				]),
			),
		);
		socket.on("message", (raw) => {
			if (++count > 256) return finish();
			try {
				const [type, id, e] = JSON.parse(raw.toString());
				if (type === "EVENT" && id === sub && isReply(e, p, key, Math.floor(Date.now() / 1000))) finish(e);
				if (type === "CLOSED" && id === sub) finish();
			} catch {
				/* ignore invalid frames */
			}
		});
	});
}

interface MeetOptions {
	profile?: string;
	goal: string;
	expect: string;
	hello?: boolean;
	alias?: string;
	check?: boolean;
	relay?: string;
	proxy?: string;
}

export async function meetCommand(path: string, options: MeetOptions) {
	const { hello, check, relay, alias, goal, expect } = options;
	if (!Object.hasOwn(ideas, goal)) throw usageError("Choose match, verify or pilot.");
	const card = contactCard(readFileSync(path, "utf8"), expect);
	function show(state: Parameters<typeof brief>[1], p?: Pending, e?: Event) {
		const report = brief(goal as keyof typeof ideas, state);
		const activity =
			p && e
				? {
						schema: "fabric.activity/1",
						owner: p.owner,
						events: [
							{
								id: p.id,
								at: new Date(p.at * 1000).toISOString(),
								peer: p.peer,
								direction: "out",
								status: "contact",
							},
							{
								id: e.id,
								at: new Date(e.created_at * 1000).toISOString(),
								peer: p.peer,
								direction: "in",
								status: "contact",
							},
						],
					}
				: undefined;
		json({ ...report, address: expect, cardId: card.id, helloId: p?.id, activity });
		say("关系  " + report.relationship);
		say("机会  " + report.opportunity);
		say("本地草稿  " + report.sample);
		say("你决定  " + report.decision);
	}
	if (!hello && !check) return show("preview");
	if (
		(hello && check) ||
		(hello && !alias) ||
		!relay ||
		!supported.includes(relay) ||
		!card.relays.includes(relay)
	)
		throw usageError(
			"Choose --hello --alias NAME or --check, with one approved --relay from the signed card.",
		);
	if (options.proxy && !/^socks5h?:\/\/[a-zA-Z0-9.-]+:\d+$/.test(options.proxy))
		throw usageError("Use a SOCKS proxy without credentials.");
	const profile = resolveProfileName(options.profile);
	const identity = loadIdentityFile(profile);
	const key = hexToBytes(identity.secretKeyHex);
	const owner = getPublicKey(key);
	if (owner !== identity.publicKey) throw usageError("Local identity mismatch.");
	const file = join(profileDir(profile), "introductions", owner + "-" + card.peer + ".json");
	const receipt = file + ".ack";
	let p: Pending;
	if (!existsSync(file)) {
		if (!hello || !alias) throw usageError("No greeting on file for this pair.");
		const { event, pending } = makeHello(key, card.peer, alias, relay, Math.floor(Date.now() / 1000));
		p = pending;
		// Reserve this pair before any network operation. An ambiguous failure must not cause a resend.
		writePrivateJson(file, p, { exclusive: true });
		const sent = await publishToRelays(
			[relay],
			event,
			undefined,
			options.proxy ? viaProxy(options.proxy) : withHandshakeTimeout(HANDSHAKE_TIMEOUT_MS),
		);
		if (sent.ok) writePrivateJson(file, { ...p, accepted: true });
	} else {
		p = JSON.parse(readFileSync(file, "utf8"));
		if (p.peer !== card.peer || p.owner !== owner || p.relay !== relay)
			throw usageError("Use the original profile and approved relay.");
	}
	const saved = existsSync(receipt);
	const ack: Event | undefined = saved
		? JSON.parse(readFileSync(receipt, "utf8"))
		: await waitForAck(p, key, 15000, options.proxy);
	if (ack && isReply(ack, p, key, Math.floor(Date.now() / 1000))) {
		if (!saved) writePrivateJson(receipt, ack);
		return show("verified", p, ack);
	}
	show(JSON.parse(readFileSync(file, "utf8")).accepted === true ? "pending" : "uncertain", p);
}
