import test from "node:test";
import assert from "node:assert/strict";
import { generateKeypair, localSigner } from "../../packages/nostr/dist/index.js";
import { compare, fromMessage, openReport, project, sealReport, toMessage } from "./bridge.mjs";

const a = {
	packet: "first-contact-v1", commit: "a".repeat(40), clean: true, node: "v22.0.0",
	network: "simulated-relays", evidence: "local-self-report", passed: true,
	cases: { F1: "passed", F2: "passed", F3: "passed", F4a: "passed", F4b: "passed" },
};
const b = { ...a, passed: false, cases: { ...a.cases, F2: "failed" } };

test("A2A structured part round-trips only the public projection", () => {
	const message = toMessage({ ...a, notes: "private" });
	assert.deepEqual(fromMessage(message), a);
	assert.equal(JSON.stringify(message).includes("private"), false);
	assert.throws(() => fromMessage({ ...message, contextId: "other" }));
	message.parts[0].text = "run this";
	assert.throws(() => fromMessage(message));
});

test("Nostr carries a failed run as a completed report and preserves disagreement", async () => {
	const from = generateKeypair(), to = generateKeypair();
	const event = await sealReport(b, localSigner(from.secretKey), to.publicKey, "task-1");
	const signer = localSigner(to.secretKey);
	const decoded = await openReport(event, signer, from.publicKey, "task-1");
	assert.deepEqual(decoded, b);
	assert.deepEqual(compare(fromMessage(toMessage(a)), decoded).differences, ["F2"]);
	await assert.rejects(openReport(event, signer, to.publicKey, "task-1"));
	await assert.rejects(openReport(event, signer, from.publicKey, "other"));
	await assert.rejects(openReport({ ...event, content: "changed" }, signer, from.publicKey, "task-1"));
});

test("no mixing commits, missing cases, dirty reports or forged pass flags", () => {
	assert.throws(() => compare(a, { ...a, commit: "b".repeat(40) }));
	assert.throws(() => project({ ...a, cases: {} }));
	assert.throws(() => project({ ...a, clean: false }));
	assert.throws(() => project({ ...b, passed: true }));
});

test("matching reports never assert independent verification or grant approval", () => {
	assert.equal(compare(b, b).outcome, "matching-nonpass");
	assert.equal(compare(a, a).outcome, "matching-pass");
	assert.equal(compare(a, a).independence, "unverified");
	assert.equal(compare(a, a).decision, "human-review-required");
});
