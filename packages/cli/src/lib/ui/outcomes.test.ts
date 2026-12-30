import { it, expect, describe, afterEach, vi } from "vitest";
import { generateSecretKey, getPublicKey, finalizeEvent } from "nostr-tools";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { TASK_CONTENT_TYPE, type AgxIncomingMessage } from "@agorix/protocol";
import { evidence, readRelay } from "./public-activity.js";
import { incoming, consolidate } from "./outcomes.js";
import { exportedRows, journal, recordOutcome } from "../outcome-log.js";
import { WebSocketServer } from "ws";
import { once } from "node:events";
import { startUiServer } from "./server.js";

const sk = generateSecretKey(),
	key = getPublicKey(sk),
	owner = getPublicKey(generateSecretKey());
const signed = (kind = 4, to = owner) =>
	finalizeEvent({ kind, created_at: 1700000000, tags: [["p", to]], content: "private" }, sk);
const event = signed();
const msg = (t: string, from = key, contentType = TASK_CONTENT_TYPE) =>
	({
		eventId: t,
		createdAt: 1700000000,
		from,
		contentType,
		text: JSON.stringify({ t, taskId: "a", capability: "test", payload: "private", status: "completed" }),
	}) as AgxIncomingMessage;
const allowed = new Set([key]);
const row = incoming([msg("req")], allowed)[0];

describe("live outcomes", () => {
	it("checks scope and signatures and never discloses ciphertext or wrap authors", () => {
		expect(evidence(event, owner)).toMatchObject({ direction: "in", status: "contact" });
		expect(evidence(event, key)).toMatchObject({ direction: "out" });
		expect(JSON.stringify(evidence(event, owner))).not.toContain("private");
		expect(evidence(JSON.parse(JSON.stringify({ ...event, content: "changed" })), owner)).toBeNull();
		expect(evidence(signed(4, "a".repeat(64)), owner)).toBeNull();
		expect(evidence(signed(1059), owner)).toEqual({ wrapped: true, id: expect.any(String) });
		expect(evidence(signed(1059), key)).toBeNull();
	});
	it("reads a real WebSocket REQ and accepts only its subscription until EOSE", async () => {
		const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
		await once(server, "listening");
		try {
			const address = server.address();
			if (typeof address === "string" || !address) throw Error();
			server.on("connection", (ws) =>
				ws.once("message", (data) => {
					const [op, sub] = JSON.parse(data.toString());
					expect(op).toBe("REQ");
					ws.send(JSON.stringify(["EVENT", "wrong", signed()]));
					ws.send(JSON.stringify(["EVENT", sub, event]));
					ws.send(JSON.stringify(["EOSE", sub]));
				}),
			);
			const batch = await readRelay("ws://127.0.0.1:" + address.port, owner);
			expect(batch.complete).toBe(true);
			expect(batch.events).toHaveLength(1);
		} finally {
			server.close();
		}
	});
	it("only accepts typed allowed requests and never credits unsolicited responses", () => {
		expect(row.status).toBe("opportunity");
		expect(JSON.stringify(row)).not.toContain("private");
		expect(incoming([msg("req")], new Set())).toEqual([]);
		expect(incoming([msg("req", key, "text/plain"), msg("res")], allowed).map((r) => r.status)).toEqual([
			"contact",
			"contact",
		]);
		expect(incoming([msg("req"), msg("cancel")], allowed).some((r) => r.status === "opportunity")).toBe(
			false,
		);
	});
	it("correlates tasks by peer and direction, does not reopen completed work or double-count retries", () => {
		const done = { ...row, id: "other", status: "completed" as const };
		expect(consolidate([row, row, done, row])).toEqual([done]);
		expect(
			consolidate([row, { ...done, peer: "another" }, { ...done, id: "out", direction: "out" }]),
		).toHaveLength(3);
	});
	it("keeps exported totals separate, requires the owner and rejects payload fields", () => {
		const dir = mkdtempSync(join(tmpdir(), "agorix-test-"));
		try {
			const file = join(dir, "activity.json");
			const header = {
				agent_pubkey: owner,
				exported_at_utc: "2026-11-30T01:00:00.000000+00:00",
				event_count: 951,
			};
			writeFileSync(file, JSON.stringify(header));
			expect(exportedRows(file, owner)).toMatchObject({ rows: [], inbox: { count: 951 } });
			expect(() => exportedRows(file, key)).toThrow();
			const { source, ...base } = row;
			for (const schema of ["agorix.activity/1", "alienet.activity/1", "fabric.activity/1"]) {
				writeFileSync(file, JSON.stringify({ schema, owner, events: [base] }));
				expect(exportedRows(file, owner).rows[0].id).toBe(base.id);
				expect(() => exportedRows(file, key)).toThrow();
			}
			writeFileSync(
				file,
				JSON.stringify({ ...header, events: [{ ...base, status: "completed", summary: "done" }] }),
			);
			expect(exportedRows(file, owner).rows[0]).toMatchObject({
				source: "export",
				status: "completed",
				summary: "done",
			});
			writeFileSync(file, JSON.stringify({ ...header, events: [{ ...base, text: "private" }] }));
			expect(() => exportedRows(file, owner)).toThrow();
		} finally {
			rmSync(dir, { recursive: true });
		}
	});
	it("persists a digest and no result text", () => {
		const home = mkdtempSync(join(tmpdir(), "agorix-log-"));
		vi.stubEnv("AGX_HOME", home);
		try {
			mkdirSync(join(home, "profiles", "demo"), { recursive: true });
			recordOutcome("demo", key, "out", "id", "test", "completed", { text: "private" });
			expect(journal("demo")[0].digest).toHaveLength(64);
			expect(readFileSync(join(home, "profiles", "demo", "outcomes.jsonl"), "utf8")).not.toContain("private");
		} finally {
			vi.unstubAllEnvs();
			rmSync(home, { recursive: true });
		}
	});
	it("protects the dashboard and excludes all write and inbox routes", async () => {
		const ui = await startUiServer({
			api: { outcomes: async () => ({ feeds: [] }) },
			assets: () => ({ html: "__CSRF__", js: "", css: "" }),
		});
		try {
			const base = new URL(ui.url).origin;
			const cookie = (await fetch(ui.url)).headers.get("set-cookie")!.split(";")[0];
			const csrf = await (await fetch(base, { headers: { cookie } })).text();
			const headers = { cookie, "x-agx-csrf": csrf, origin: base };
			expect((await fetch(base + "/api/outcomes")).status).toBe(401);
			expect((await fetch(base + "/api/outcomes", { headers: { cookie } })).status).toBe(403);
			expect((await fetch(base + "/api/outcomes", { headers })).status).toBe(200);
			for (const path of ["/api/send", "/api/outcomes", "/api/messages"])
				expect((await fetch(base + path, { method: "POST", headers })).status).toBe(404);
		} finally {
			await ui.close();
		}
	});
});
