// Optional, local first-contact profile. Never treat a packet as executable code.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { encodeTaskEnvelope, parseTaskEnvelope, TASK_CONTENT_TYPE } from "../../packages/core/dist/index.js";
import { openMessageEvent, signMessageEvent, verifyEvent } from "../../packages/nostr/dist/index.js";

const packet = JSON.parse(readFileSync(new URL("../../conformance/packets/first-contact.json", import.meta.url)));
const ids = Object.keys(packet.acceptance);
const statuses = new Set(["passed", "failed", "skipped", "pending", "todo", "missing"]);

function requireField(ok, message) {
	if (!ok) throw new Error(message);
}

// Project only public fields. Extra metadata stays with the local source.
export function project(report) {
	requireField(report?.packet === packet.id && report.clean === true &&
		typeof report.commit === "string" && /^[a-f0-9]{40}$/.test(report.commit), "Unpinned or dirty report");
	requireField(report.network === "simulated-relays" && report.evidence === "local-self-report" &&
		typeof report.node === "string" && /^v\d+\.\d+\.\d+$/.test(report.node), "Unexpected evidence type");
	requireField(report.cases && Object.keys(report.cases).length === ids.length &&
		ids.every(id => Object.hasOwn(report.cases, id) && statuses.has(report.cases[id])), "Invalid case set");
	const cases = Object.fromEntries(ids.map(id => [id, report.cases[id]]));
	const passed = ids.every(id => cases[id] === "passed");
	requireField(report.passed === passed, "Inconsistent verdict");
	return { packet: packet.id, commit: report.commit, clean: true, node: report.node,
		evidence: report.evidence, network: report.network, cases, passed };
}

const context = report => report.packet + "/" + report.commit;

// A2A v1 Message subset only. No HTTP endpoint, authentication or role inference.
export function toMessage(report) {
	const data = project(report);
	return { role: "ROLE_AGENT", messageId: randomUUID(), contextId: context(data),
		parts: [{ mediaType: "application/json", data }] };
}

export function fromMessage(message) {
	const part = message?.parts?.[0];
	requireField(message?.role === "ROLE_AGENT" && typeof message.messageId === "string" &&
		message.messageId.length > 0 && Array.isArray(message.parts) && message.parts.length === 1 &&
		part?.mediaType === "application/json" && part.data && !["text", "raw", "url"].some(k => k in part),
		"Unsupported A2A message");
	const report = project(part.data);
	requireField(message.contextId === context(report), "Wrong A2A context");
	return report;
}

// 'completed' means the verifier finished reporting, even if tests failed.
export async function sealReport(report, signer, recipientPubkey, taskId) {
	const output = project(report);
	requireField(typeof taskId === "string" && taskId.length > 0 && taskId.length <= 200, "Invalid task ID");
	const { event } = await signMessageEvent({
		signer, recipientPubkey, nowSec: Math.floor(Date.now() / 1000),
		contextId: taskId, contentType: TASK_CONTENT_TYPE,
		text: encodeTaskEnvelope({ t: "res", taskId, status: "completed", output }),
	});
	return event;
}

export async function openReport(event, signer, expectedSender, taskId) {
	// Verify the serialized copy as received. Never trust a cached in-memory verdict.
	const wire = JSON.parse(JSON.stringify(event));
	requireField(verifyEvent(wire), "Invalid wrap");
	const opened = await openMessageEvent({ event: wire, signer });
	requireField(opened?.senderPubkey === expectedSender && opened?.contextId === taskId &&
		opened?.contentType === TASK_CONTENT_TYPE, "Unexpected sender or context");
	const task = parseTaskEnvelope(opened.text);
	requireField(task?.t === "res" && task.status === "completed" && task.taskId === taskId,
		"Expected a correlated result");
	return project(task.output);
}

export function compare(left, right) {
	const a = project(left), b = project(right);
	requireField(a.commit === b.commit, "Different revisions");
	const differences = ids.filter(id => a.cases[id] !== b.cases[id]);
	return { packet: a.packet, commit: a.commit, nodes: [a.node, b.node], differences,
		outcome: differences.length ? "disagreement" : a.passed ? "matching-pass" : "matching-nonpass",
		independence: "unverified", decision: "human-review-required" };
}
