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
		localNote: text.optional(),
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
	const events = [r.hello, r.ack, r.request, ...(r.reply ? [r.reply] : [])];
	if (
		r.owner !== toHexPubkey(owner) ||
		r.peer === r.owner ||
		new Set(events.map((e) => e.id)).size !== events.length ||
		events.some(
			(e, i) =>
				Date.parse(e.at) > Date.now() + 120000 ||
				(i > 0 && Date.parse(e.at) < Date.parse(events[i - 1].at) - 120000),
		)
	)
		throw Error("unexpected round");
	return { ...r, owner: toDisplayNpub(r.owner), peer: toDisplayNpub(r.peer) };
}
