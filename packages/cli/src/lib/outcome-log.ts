import { appendFileSync, existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { normalizePubkey } from "@agorix/nostr";
import { toDisplayNpub } from "./peer.js";
import { profileDir } from "./paths.js";
import { scanForSecrets } from "./ui/secrets-scan.js";
import { neutralizeControls } from "./inbound-lines.js";
import type { Row } from "../ui-client/outcome-types.js";

const safe = z
	.string()
	.trim()
	.min(1)
	.max(240)
	.refine((v) => !scanForSecrets(v).length && v === neutralizeControls(v));
const entry = z
	.object({
		id: safe,
		peer: z
			.string()
			.refine((s) => !!normalizePubkey(s))
			.transform(toDisplayNpub),
		direction: z.enum(["in", "out"]),
		at: z.iso.datetime({ offset: true }).transform((t) => new Date(t).toISOString()),
		status: z.enum(["contact", "opportunity", "working", "completed", "failed", "processed", "unknown"]),
		taskId: safe.optional(),
		capability: safe.optional(),
		summary: safe.optional(),
		digest: z
			.string()
			.regex(/^[a-f0-9]{64}$/)
			.optional(),
	})
	.strict()
	.refine((r) => r.status === "contact" || !!(r.taskId && r.capability));
const schema = z
	.object({
		schema: z.enum(["agorix.activity/1", "alienet.activity/1", "fabric.activity/1"]),
		owner: z.string(),
		events: z.array(entry).max(5000),
	})
	.strict();
const filename = (profile: string) => join(profileDir(profile), "outcomes.jsonl");

export function exportedRows(
	path: string,
	owner: string,
): { rows: Row[]; name?: string; inbox?: { at: string; count: number } } {
	if (statSync(path).size > 4 * 1024 * 1024) throw Error("oversize");
	const data = JSON.parse(readFileSync(path, "utf8"));
	if (data.agent_pubkey !== undefined) {
		const header = z
			.object({
				agent: safe.optional(),
				agent_pubkey: z.string(),
				exported_at_utc: z.iso.datetime({ offset: true }),
				event_count: z.number().int().nonnegative(),
				events: z.array(entry).max(5000).optional(),
			})
			.parse(data);
		if (normalizePubkey(header.agent_pubkey) !== owner) throw Error("wrong identity");
		return {
			name: header.agent,
			inbox: { at: header.exported_at_utc, count: header.event_count },
			rows: (header.events ?? []).map((row) => ({ ...row, source: "export" })),
		};
	}
	const view = schema.parse(data);
	if (normalizePubkey(view.owner) !== owner) throw Error("wrong identity");
	return { rows: view.events.map((row) => ({ ...row, source: "export" })) };
}

// Opt-in, never record payloads, response text or handler errors.
export function recordOutcome(
	profile: string,
	peer: string,
	direction: Row["direction"],
	taskId: string,
	capability: string,
	status: Row["status"],
	result?: unknown,
) {
	try {
		const digest =
			result === undefined ? undefined : createHash("sha256").update(JSON.stringify(result)).digest("hex");
		const row = entry.parse({
			id: randomUUID(),
			at: new Date().toISOString(),
			peer,
			direction,
			taskId,
			capability,
			status,
			digest,
		});
		appendFileSync(filename(profile), JSON.stringify(row) + "\n", { mode: 0o600 });
	} catch {
		console.error("Could not save local outcome metadata.");
	}
}

export function journal(profile: string): Row[] {
	const file = filename(profile);
	if (!existsSync(file)) return [];
	return readFileSync(file, "utf8")
		.trim()
		.split("\n")
		.filter(Boolean)
		.map((line) => ({ ...entry.parse(JSON.parse(line)), source: "journal" }));
}
