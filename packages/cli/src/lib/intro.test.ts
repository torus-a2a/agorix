import { readFileSync } from "node:fs";
import { finalizeEvent, generateSecretKey, getPublicKey, nip04, nip19, verifyEvent } from "nostr-tools";
import { describe, expect, it } from "vitest";
import { brief, contactCard, isReply, makeHello } from "./intro.js";

const invitation = readFileSync(new URL("../../../../meet/signed-card.json", import.meta.url), "utf8");
const expected = "npub1g9fts597rcfms6t3nvtxm3sy7pe0wc26r4e3nm34dhc398qg46tsjedmu6";
const a = generateSecretKey(),
	b = generateSecretKey(),
	peer = getPublicKey(b),
	owner = getPublicKey(a);
const at = 1800000000;
const { event, pending } = makeHello(a, peer, "visitor", "wss://nos.lol", at);
function reply(body: object, key = b, tags = [["p", owner]], created_at = at) {
	return finalizeEvent(
		{ kind: 4, created_at, tags, content: nip04.encrypt(key, owner, JSON.stringify(body)) },
		key,
	);
}
const ack = { type: "nostr-node-ack", nonce: pending.nonce };
describe("owner-first introductions", () => {
	it("verifies the published route against a pinned address, rejects substitution", () => {
		expect(contactCard(invitation, expected).id).toBe(
			"33c2ae6c0a360bc61ec230f12a3feb0beb52e58616fb3125ead67209cf58d440",
		);
		expect(() => contactCard(invitation, nip19.npubEncode(peer))).toThrow();
		expect(() => contactCard(invitation.replace("nos.lol", "evil.example"), expected)).toThrow();
	});
	it("sends only the agreed encrypted fields and verifies the peer's echo", () => {
		expect(verifyEvent(event)).toBe(true);
		expect(JSON.parse(nip04.decrypt(b, owner, event.content))).toEqual({
			type: "nostr-node-hello",
			version: 2,
			nonce: pending.nonce,
			node_pubkey: owner,
			node_npub: nip19.npubEncode(owner),
			name: "visitor",
			relays: ["wss://nos.lol"],
		});
		expect(isReply(reply(ack), pending, a, at)).toBe(true);
		expect(isReply(reply({ type: ack.type, in_reply_to: pending.nonce }), pending, a, at)).toBe(true);
	});
	it("binds the echoed node, signing core and original event together", () => {
		const core = {
			...ack,
			version: 2,
			node_pubkey: owner,
			core_pubkey: peer,
			core_npub: nip19.npubEncode(peer),
			hello_event_id: pending.id,
		};
		expect(isReply(reply(core), pending, a, at)).toBe(true);
		for (const change of [
			{ hello_event_id: undefined },
			{ hello_event_id: "0".repeat(64) },
			{ core_pubkey: owner },
			{ core_npub: nip19.npubEncode(owner) },
			{ core_npub: undefined },
			{ version: 1 },
			{ node_npub: nip19.npubEncode(peer) },
		])
			expect(isReply(reply({ ...core, ...change }), pending, a, at)).toBe(false);
	});
	it("rejects tampering, wrong peer, replay, ordinary DMs and ambiguous recipients", () => {
		const tampered = reply(ack);
		tampered.sig = "0".repeat(128);
		for (const e of [
			tampered,
			reply(ack, generateSecretKey()),
			reply(ack, b, [
				["p", owner],
				["p", peer],
			]),
			reply(ack, b, [["p", peer]]),
			reply(ack, b, undefined, at - 121),
			reply(ack, b, undefined, at + 121),
			reply(ack, b, undefined, at + 86401),
			reply({ ...ack, nonce: "xyz" }),
			reply({ ...ack, type: "hello" }),
			reply({ ...ack, in_reply_to: "wrong" }),
		]) {
			expect(isReply(e, pending, a, at)).toBe(false);
		}
		expect(isReply(reply(ack), makeHello(a, peer, "visitor", "wss://nos.lol", at).pending, a, at)).toBe(
			false,
		);
	});
	it("keeps drafts and contact distinct from delivery", () => {
		expect(brief("verify", "preview").sample).toContain("复算");
		expect(brief("pilot", "pending").relationship).toContain("等待");
		expect(brief("match", "verified").source).toEqual("local-draft");
		expect(() => makeHello(a, peer, "private@example.org", "wss://nos.lol", at)).toThrow();
	});
});
