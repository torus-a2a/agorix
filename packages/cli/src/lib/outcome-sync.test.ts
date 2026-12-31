import { it, expect, describe, vi } from "vitest";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { generateSecretKey, getPublicKey } from "nostr-tools";
import { localSigner, type NostrEvent } from "@agorix/nostr";
import { WebSocketServer } from "ws";
import { newest, seal, mergeBatch, project, receiver, publisher } from "./outcome-sync.js";
import { toDisplayNpub } from "./peer.js";
import type { Feed, Row } from "../ui-client/outcome-types.js";
const alice = generateSecretKey(),
	bob = generateSecretKey(),
	owner = getPublicKey(alice),
	to = getPublicKey(bob),
	other = getPublicKey(generateSecretKey());
const now = Math.floor(Date.now() / 1000);
const make = (i: number): Row => ({
	id: "private-" + i,
	peer: other,
	at: new Date((now - 300 + i) * 1000).toISOString(),
	direction: "in",
	source: "export",
	status: "opportunity",
	taskId: "confidential-" + i,
	summary: "private text",
	capability: "sensitive-label",
	digest: "b".repeat(64),
});
const feed = (): Feed => ({ name: "agent", owner, rows: [], held: 0, wrapped: 0, sources: [] });
const rows = [
	make(0),
	{ ...make(1), status: "completed" as const, capability: "code.review" },
	{ ...make(2), status: "contact" as const },
];
describe("owner activity replication", () => {
	it("separates an exact contact from a signed task state and a returned work product", async () => {
		const request = make(0);
		const event = { id: request.id, at: request.at };
		const f = feed();
		f.round = {
			schema: "agorix.round/1", owner: toDisplayNpub(owner), peer: toDisplayNpub(other),
			taskId: request.taskId!, request: event, hello: event, ack: event,
			title: "Review", opportunity: "Check", from: "A", to: "B",
		};
		const merge = async (rows: Row[]) => {
			f.rows = [];
			const sealed = await seal(project(rows, owner, to), localSigner(alice), to, now);
			mergeBatch(f, (await newest(sealed, localSigner(bob), owner, now))!, owner, to);
			return f.roundSync?.status;
		};
		const contact = { ...request, status: "contact" as const, taskId: undefined };
		const result = { ...request, id: "result", status: "completed" as const };
		expect(await merge([contact])).toBe("contact");
		const reminder = { ...contact, id: "reminder" };
		expect(await merge([reminder])).toBeUndefined();
		f.round.followUp = { ...event, id: reminder.id };
		expect(await merge([reminder])).toBe("contact");
		expect(f.roundSync?.followUp).toBe(true);
		expect(await merge([reminder, result])).toBe("completed");
		expect(f.roundSync?.followUp).toBe(false);
		expect(await merge([contact, result])).toBe("completed");
		expect(f.round.reply).toBeUndefined();
		for (const row of [
			{ ...contact, id: "other" }, { ...result, direction: "out" as const },
			{ ...result, taskId: "another" }, { ...result, peer: to },
			{ ...result, at: new Date((now - 7200) * 1000).toISOString() },
		]) expect(await merge([row])).toBeUndefined();
	});
	it("sends only fixed fields and scopes aliases to the receiver", () => {
		const items = project(rows, owner, to),
			wire = JSON.stringify(items);
		for (const value of ["private", "sensitive-label", "confidential", other, "b".repeat(64)])
			expect(wire).not.toContain(value);
		expect(items[0].peer).not.toBe(project(rows, owner, getPublicKey(generateSecretKey()))[0].peer);
		expect(items[0].at % 60).toBe(0);
		expect(items.find((r) => r.status === "completed")?.capability).toBe("code.review");
		expect(items.find((r) => r.status === "opportunity")?.capability).toBe("other");
		expect(project([{ ...make(0), peer: owner }], owner, to)).toEqual([]);
		expect(project([{ ...make(0), peer: to }], owner, to)).toHaveLength(1);
	});
	it("retains the latest state per direction before rounding dates to the minute", () => {
		const first = make(0),
			later = { ...make(1), taskId: first.taskId, status: "completed" as const };
		const result = project([later, first, { ...make(2), taskId: first.taskId, direction: "out" }], owner, to);
		expect(result).toHaveLength(2);
		expect(result.find((r) => r.direction === "in")?.status).toBe("completed");
		expect(result.find((r) => r.direction === "out")?.status).toBe("opportunity");
	});
	it("requires both the intended signer and the recipient, rejects tampering and expiry", async () => {
		const [event] = await seal(project(rows, owner, to), localSigner(alice), to, now);
		expect((await newest([event], localSigner(bob), owner, now))?.items).toHaveLength(3);
		expect(await newest([event], localSigner(bob), other, now)).toBeUndefined();
		expect(await newest([event], localSigner(alice), owner, now)).toBeUndefined();
		expect(await newest([event], localSigner(bob), owner, now + 3 * 86400)).toBeUndefined();
		expect(
			await newest(
				[JSON.parse(JSON.stringify({ ...event, content: "altered" }))],
				localSigner(bob),
				owner,
				now,
			),
		).toBeUndefined();
	});
	it("merges a complete newer batch only, independent of order and duplicates", async () => {
		const prev = await seal([], localSigner(alice), to, now - 1);
		const next = await seal(
			project(
				Array.from({ length: 34 }, (_, i) => make(i)),
				owner,
				to,
			),
			localSigner(alice),
			to,
			now,
		);
		expect(next).toHaveLength(2);
		expect((await newest([...prev, next[1], next[1]], localSigner(bob), owner, now))?.version).toBe(now - 1);
		const batch = await newest([...next.reverse(), ...prev, ...next], localSigner(bob), owner, now);
		expect(batch?.items).toHaveLength(34);
		const f = feed();
		f.rows = [
			{ ...make(0), peer: toDisplayNpub(other), source: "nostr", status: "contact", taskId: undefined },
		];
		mergeBatch(f, batch!, owner, to);
		expect(f.rows).toHaveLength(34);
		expect(f.rows.every((row) => row.status === "opportunity")).toBe(true);
		expect(new Set(f.rows.map((x) => x.peer)).size).toBe(1);
	});
	it("publishes over a WebSocket relay, suppresses unchanged snapshots and recovers encrypted cache after restart", async () => {
		const home = mkdtempSync(join(tmpdir(), "agorix-sync-"));
		vi.stubEnv("AGX_HOME", home);
		const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
		await once(server, "listening");
		const events: NostrEvent[] = [];
		try {
			const address = server.address();
			if (!address || typeof address === "string") throw Error();
			const url = "ws://127.0.0.1:" + address.port;
			server.on("connection", (ws) =>
				ws.on("message", (data) => {
					const [op, value, filter] = JSON.parse(data.toString());
					if (op === "EVENT") {
						events.push(value);
						ws.send(JSON.stringify(["OK", value.id, true, ""]));
					} else if (op === "REQ") {
						for (const event of events)
							if (!filter.until || event.created_at <= filter.until)
								ws.send(JSON.stringify(["EVENT", value, event]));
						ws.send(JSON.stringify(["EOSE", value]));
					}
				}),
			);
			const send = publisher(localSigner(alice), owner, to, [url]);
			expect((await send(rows)).accepted).toBe(1);
			expect((await send(rows)).changed).toBe(false);
			expect(events[0].kind).toBe(1059);
			expect(JSON.stringify(events)).not.toContain("code.review");
			const view = feed();
			await receiver("test", localSigner(bob), owner, [url])(view);
			expect(view.sync?.records).toBe(3);
			expect(view.rows.some((r) => r.status === "completed")).toBe(true);
			const dir = join(home, "profiles", "test");
			expect(readFileSync(join(dir, readdirSync(dir)[0]), "utf8")).not.toContain("opportunity");
			events.length = 0;
			const cached = feed();
			await receiver("test", localSigner(bob), owner, [url])(cached);
			expect(cached.rows).toEqual(view.rows);
		} finally {
			server.close();
			vi.unstubAllEnvs();
			rmSync(home, { recursive: true });
		}
	}, 20000);
});
