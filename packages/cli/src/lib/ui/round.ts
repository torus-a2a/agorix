import { readFileSync, statSync } from "node:fs";
import { z } from "zod";
import { scanForSecrets } from "./secrets-scan.js";
import { neutralizeControls } from "../inbound-lines.js";
import { toDisplayNpub, toHexPubkey } from "../peer.js";

const hex = z.string().regex(/^[0-9a-f]{64}$/);
const text = z
	.string()
	.trim()
	.min(1)
	.max(240)
	.refine((x) => x === neutralizeControls(x) && !scanForSecrets(x).length);
const evidence = z.object({ id: hex, at: z.iso.datetime({ offset: true }) }).strict();
// Public work is a separate local reference. It cannot supply a remote reply or acceptance.
const login = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/);
const publication = z.object({
	repository: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_-][A-Za-z0-9._-]{0,99}$/),
	pr: z.number().int().positive().max(2147483647),
	commit: z.string().regex(/^[a-f0-9]{40}$/),
	author: login,
	mergedBy: login,
	mergedAt: z.iso.datetime({ offset: true }).refine((v) => Date.parse(v) <= Date.now() + 120000),
	title: text,
	checks: z.array(text).min(1).max(6),
}).strict();
const schema = z
	.object({
		schema: z.enum(["agorix.round/1", "alienet.round/1", "nostrjam.round/1"]).transform(() => "agorix.round/1" as const),
		owner: hex,
		peer: hex,
		from: text,
		to: text,
		title: text,
		opportunity: text,
		taskId: text,
		hello: evidence,
		ack: evidence,
		request: evidence,
		followUp: evidence.optional(),
		localNote: text.optional(),
		publication: publication.optional(),
		reply: evidence
			.extend({
				state: z.enum(["received", "declined", "delivered"]),
				summary: text,
				items: z.array(text).max(8),
			})
			.strict()
			.optional(),
	})
	.strict();

// A private summary supplied by a local client. Never inflate the network counters or
// promote a delivery to human acceptance. Only public metadata is matched independently.
export function readRound(path: string, owner: string) {
	if (statSync(path).size > 32768) throw Error("oversize");
	const r = schema.parse(JSON.parse(readFileSync(path, "utf8")));
	const events = [r.hello, r.ack, r.request, ...(r.followUp ? [r.followUp] : []), ...(r.reply ? [r.reply] : [])];
	if (
		r.owner !== toHexPubkey(owner) ||
		r.peer === r.owner ||
		new Set(events.map((e) => e.id)).size !== events.length ||
		events.some(
			(e, i) =>
				Date.parse(e.at) > Date.now() + 120000 ||
				(i > 0 && Date.parse(e.at) < Date.parse(e === r.reply ? r.request.at : events[i - 1].at) - 120000),
		)
	)
		throw Error("unexpected round");
	return { ...r, owner: toDisplayNpub(r.owner), peer: toDisplayNpub(r.peer) };
}
