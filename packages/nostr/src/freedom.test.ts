import { beforeEach, expect, it, vi } from "vitest";
import { AgxClient, encodeTaskEnvelope, parseTaskEnvelope, TASK_CONTENT_TYPE } from "@alienet/protocol";
import { type Event, generateSecretKey } from "nostr-tools";
import { NostrTransport } from "./nostr-transport";
import { localSigner } from "./signer";
import { pollInbox, publishToRelays } from "./relay-pool";
import { resolvePeerRelaysWithPins } from "./discovery";

// Keep production envelopes, signers, delivery policy and receipt parsing.
// Only the directory and relay boundary are simulated. No public traffic.
vi.mock("./discovery", () => ({
	resolvePeerRelaysWithPins: vi.fn(async () => { throw new Error("offline"); }),
	resolvePeerCard: vi.fn(async () => null),
}));
vi.mock("./relay-pool", () => ({
	pollInbox: vi.fn(),
	publishToRelays: vi.fn(),
}));

const primary = "wss://first.invalid";
const mirror = "wss://second.invalid";
const stores = new Map<string, Event[]>();

beforeEach(() => {
	vi.clearAllMocks();
	stores.clear();
	stores.set(primary, []);
	stores.set(mirror, []);
	vi.mocked(publishToRelays).mockImplementation(async (urls, event) => {
		const rejected = [];
		for (const relay of urls) {
			const store = stores.get(relay);
			if (store) store.push(JSON.parse(JSON.stringify(event)));
			else rejected.push({ relay, error: "refused", kind: "refused" as const });
		}
		const accepted = urls.length - rejected.length;
		return { ok: accepted > 0, accepted, total: urls.length, rejected, errors: rejected.map(r => r.error) };
	});
	vi.mocked(pollInbox).mockImplementation(async ({ relays, pubkey }) => {
		const inbox = new Map<string, Event>();
		for (const url of relays) {
			for (const event of stores.get(url) ?? []) {
				if (event.tags.some(([k, v]) => k === "p" && v === pubkey)) inbox.set(event.id, event);
			}
		}
		return { events: [...inbox.values()], complete: relays.every(url => stores.has(url)) };
	});
});

function host(key = generateSecretKey(), relays = [primary]) {
	return NostrTransport.create({ signer: localSigner(key), relays });
}

async function propose(sender: NostrTransport, receiver: NostrTransport) {
	return sender.publishMessage(receiver.whoami(), {
		text: encodeTaskEnvelope({ t: "req", taskId: "first", capability: "demo", payload: {} }),
		contentType: TASK_CONTENT_TYPE,
		contextId: "thread",
	});
}

async function heldExchange(relays: string[]) {
	const key = generateSecretKey();
	const sender = await host(key, relays);
	const receiver = await host(generateSecretKey(), relays);
	const onMessage = vi.fn();
	const handler = vi.fn(() => "unexpected");
	const agent = new AgxClient({ transport: receiver, onMessage });
	agent.handle("demo", handler);
	const sent = await propose(sender, receiver);
	expect(sent.ok).toBe(true);
	await agent.pump();
	await agent.pump(); // relay repeats the same wrap
	await agent.tasksSettled();
	expect(onMessage).toHaveBeenCalledTimes(1);
	expect(handler).not.toHaveBeenCalled();
	const { messages, receipts } = await sender.poll({ since: 0 });
	expect(messages).toEqual([]);
	expect(receipts).toHaveLength(1);
	expect(receipts[0]).toMatchObject({
		from: receiver.whoami(),
		receipt: { status: "quarantined", contextId: sent.contextId, refEventId: sent.eventId },
	});
	await agent.stop();
	return { sender, key, receipts };
}

it("F1: first contact earns a held receipt without execution or replay", async () => {
	await heldExchange([primary]);
});

it("F2: known keys still exchange work when discovery is down", async () => {
	const sender = await host();
	const receiver = await host();
	const handler = vi.fn(() => "done");
	const agent = new AgxClient({
		transport: receiver,
		authorize: ({ from }) => from === sender.whoami(),
	});
	agent.handle("demo", handler);
	const sent = await propose(sender, receiver);
	expect(sent.ok).toBe(true);
	await agent.pump();
	await agent.tasksSettled();
	expect(resolvePeerRelaysWithPins).toHaveBeenCalled();
	expect(handler).toHaveBeenCalledTimes(1);
	const { messages, receipts } = await sender.poll({ since: 0 });
	expect(receipts).toMatchObject([{ from: receiver.whoami(), receipt: {
		refEventId: sent.eventId, status: "delivered",
	} }]);
	expect(messages).toHaveLength(1);
	expect(messages[0].from).toBe(receiver.whoami());
	expect(parseTaskEnvelope(messages[0].text)).toMatchObject({
		t: "res", taskId: "first", status: "completed", output: "done",
	});
	await agent.stop();
});

it("F3: the same key on a fresh host opens the retained receipt", async () => {
	const { key, sender, receipts } = await heldExchange([primary, mirror]);
	stores.delete(primary);
	const moved = await host(key, [mirror]);
	expect(moved.whoami()).toBe(sender.whoami());
	expect((await moved.poll({ since: 0 })).receipts).toEqual(receipts);
	// Deliver the same ciphertext even to the unrelated key, bypassing relay filtering.
	const retained = stores.get(mirror)!;
	vi.mocked(pollInbox).mockResolvedValueOnce({ events: retained, complete: true });
	const unrelated = await host();
	expect((await unrelated.poll({ since: 0 })).receipts).toEqual([]);
});

it("F4a: a second relay carries the exchange after one refuses", async () => {
	stores.delete(primary);
	await heldExchange([primary, mirror]);
	expect(stores.get(mirror)).toHaveLength(2);
});

it("F4b: all relays refusing cannot be reported as a successful send", async () => {
	stores.clear();
	const sender = await host(generateSecretKey(), [primary, mirror]);
	expect((await propose(sender, await host())).ok).toBe(false);
});
