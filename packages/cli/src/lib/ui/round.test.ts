import { it, expect } from "vitest";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readRound } from "./round.js";
it("only shows a scoped round and rejects extra data, duplicate evidence and credentials", () => {
	const dir = mkdtempSync(join(tmpdir(), "round-"));
	try {
		const path = join(dir, "round.json");
		const item = (n: number) => ({
			at: new Date(Date.now() - 10000 + n * 1000).toISOString(),
			id: String(n).repeat(64),
		});
		const data = {
			schema: "agorix.round/1",
			owner: "a".repeat(64),
			peer: "b".repeat(64),
			from: "a",
			to: "b",
			title: "Trial",
			opportunity: "Review",
			taskId: "test1",
			hello: item(1),
			ack: item(2),
			request: item(3),
		};
		const read = (x: object) => {
			writeFileSync(path, JSON.stringify({ ...data, ...x }));
			return readRound(path, data.owner);
		};
		expect(read({ schema: "alienet.round/1" }).schema).toBe("agorix.round/1");
		expect(read({ schema: "nostrjam.round/1" }).schema).toBe("agorix.round/1");
		expect(read({}).reply).toBeUndefined();
		const publication = {
			repository: "owner/project", pr: 4, commit: "a".repeat(40),
			author: "author", mergedBy: "maintainer", mergedAt: item(3).at,
			title: "Review", checks: ["Checked"],
		};
		expect(read({ publication }).publication).toEqual(publication);
		expect(read({ publication }).reply).toBeUndefined();
		for (const bad of [
			{ repository: "../bad" }, { repository: "host/path?token" }, { pr: 0 }, { commit: "a" },
			{ mergedAt: new Date(Date.now() + 3600000).toISOString() },
			{ checks: ["Bearer " + "x".repeat(30)] }, { raw: "body" },
		]) expect(() => read({ publication: { ...publication, ...bad } })).toThrow();
		expect(
			read({ reply: { ...item(4), state: "delivered", summary: "Result", items: ["One"] } }).reply?.items,
		).toEqual(["One"]);
		for (const x of [
			{ peer: data.owner },
			{ owner: data.peer },
			{ ack: data.hello },
			{ followUp: data.request },
			{ followUp: { ...item(4), at: new Date(0).toISOString() } },
			{ raw: "body" },
			{ localNote: "Bearer " + "x".repeat(30) },
			{ reply: { ...item(4), state: "accepted", summary: "ok", items: [] } },
		])
			expect(() => read(x)).toThrow();
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
