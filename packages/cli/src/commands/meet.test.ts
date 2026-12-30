import { writeFileSync } from "node:fs";
import { join } from "node:path";
import {
	finalizeEvent,
	generateSecretKey,
	getPublicKey,
	nip04,
	nip19,
	verifyEvent,
	type Event,
} from "nostr-tools";
import { expect, it, vi } from "vitest";
import { createIdentity, saveIdentity } from "../lib/identity.js";
import { setJsonMode } from "../lib/output.js";
import { agxHome } from "../lib/paths.js";
import { sandbox } from "../test/helpers.js";
import { meetCommand } from "./meet.js";

const wire = vi.hoisted(() => ({ publish: vi.fn(), read: vi.fn() }));
vi.mock("@alienet/nostr", async (importOriginal) => ({
	...(await importOriginal<typeof import("@alienet/nostr")>()),
	publishToRelays: wire.publish,
}));
vi.mock("ws", async () => {
	const { EventEmitter } = await import("node:events");
	class LocalSocket extends EventEmitter {
		readyState = 1;
		constructor() {
			super();
			queueMicrotask(() => this.emit("open"));
		}
		send(raw: string) {
			wire.read(this, JSON.parse(raw));
		}
		terminate() {
			this.readyState = 3;
			this.emit("close");
		}
	}
	return { default: LocalSocket, WebSocket: LocalSocket };
});

it("previews offline, resumes one greeting, and emits contact evidence only on a verified reply", async () => {
	const box = sandbox();
	const out = vi.spyOn(console, "log").mockImplementation(() => {});
	setJsonMode(true);
	try {
		const key = generateSecretKey(),
			pubkey = getPublicKey(key),
			relay = "wss://nos.lol",
			relays = [relay];
		const npub = nip19.npubEncode(pubkey);
		const content = JSON.stringify({
			type: "nostr-contact-card",
			version: 2,
			npub,
			pubkey_hex: pubkey,
			nprofile: nip19.nprofileEncode({ pubkey, relays }),
			relays,
			protocol: "NIP-04 encrypted DM (kind 4)",
			hello: { type: "nostr-node-hello", version: 2 },
		});
		const card = finalizeEvent(
			{
				kind: 30078,
				created_at: Math.floor(Date.now() / 1000),
				tags: [["d", "nostr-contact-card"]],
				content,
			},
			key,
		);
		const path = join(agxHome(), "card.json");
		writeFileSync(path, JSON.stringify(card));
		const options = { expect: npub, goal: "match", profile: "default" };
		const greeting = { ...options, hello: true, alias: "visitor", relay };
		const report = () => JSON.parse(out.mock.calls.at(-1)![0]);
		await meetCommand(path, options);
		expect(report().state).toBe("preview");
		expect(report().schema).toBe("alienet.introduction/1");
		await expect(meetCommand(path, { ...greeting, relay: "wss://localhost" })).rejects.toThrow();
		expect(wire.publish).not.toHaveBeenCalled();
		expect(wire.read).not.toHaveBeenCalled();
		const local = createIdentity();
		saveIdentity("default", local);
		let response: Event;
		wire.publish.mockImplementation(async (_relays, e: Event) => {
			expect(verifyEvent(e)).toBe(true);
			const { nonce } = JSON.parse(nip04.decrypt(key, local.publicKey, e.content));
			response = finalizeEvent(
				{
					kind: 4,
					created_at: e.created_at,
					tags: [["p", local.publicKey]],
					content: nip04.encrypt(
						key,
						local.publicKey,
						JSON.stringify({ type: "nostr-node-ack", nonce, text: "never reflect this" }),
					),
				},
				key,
			);
			return { ok: true };
		});
		wire.read.mockImplementationOnce((ws, [, sub]) =>
			ws.emit("message", JSON.stringify(["CLOSED", sub, "offline"])),
		);
		await meetCommand(path, greeting);
		expect(report().state).toBe("pending");
		expect(report().activity).toBeUndefined();
		wire.read.mockImplementationOnce((ws, [, sub, filter]) => {
			expect(filter).toMatchObject({ authors: [pubkey], "#p": [local.publicKey] });
			ws.emit("message", JSON.stringify(["EVENT", sub, response]));
		});
		await meetCommand(path, { ...options, relay, check: true });
		expect(report().state).toBe("verified");
		expect(report().activity.schema).toBe("alienet.activity/1");
		expect(report().activity.events.map((e: { status: string }) => e.status)).toEqual(["contact", "contact"]);
		expect(JSON.stringify(report())).not.toContain("never reflect");
		await meetCommand(path, greeting);
		expect(report().state).toBe("verified");
		expect(wire.publish).toHaveBeenCalledTimes(1);
		expect(wire.read).toHaveBeenCalledTimes(2);
	} finally {
		setJsonMode(false);
		out.mockRestore();
		box.restore();
	}
});
