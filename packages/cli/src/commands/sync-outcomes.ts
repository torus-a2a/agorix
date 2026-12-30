import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as wait } from "node:timers/promises";
import type { AgxSigner } from "@nostr-agx/nostr";
import { effectiveProfile, resolveProfileName } from "../lib/config.js";
import { usageError } from "../lib/errors.js";
import { loadIdentity } from "../lib/identity.js";
import { exportedRows } from "../lib/outcome-log.js";
import { project, publisher } from "../lib/outcome-sync.js";
import { toHexPubkey } from "../lib/peer.js";
import { createOutcomes } from "../lib/ui/outcomes.js";
import { info, json, warn } from "../lib/output.js";
import type { Row } from "../ui-client/outcome-types.js";

interface SyncOptions {
	profile?: string;
	owner: string;
	to: string;
	relay: string[];
	watchProxy?: string;
	activityFile?: string;
	adapter?: string;
	once?: boolean;
	dryRun?: boolean;
}

export async function syncOutcomesCommand(options: SyncOptions) {
	const owner = toHexPubkey(options.owner),
		to = toHexPubkey(options.to);
	if (owner === to) throw usageError("Choose a different receiver identity.");
	const relays = [...new Set(options.relay)];
	if (
		!relays.length ||
		relays.length > 8 ||
		!relays.every((r) => {
			try {
				const url = new URL(r);
				return (
					!url.username &&
					!url.password &&
					!url.hash &&
					(url.protocol === "wss:" ||
						(url.protocol === "ws:" && ["127.0.0.1", "[::1]"].includes(url.hostname)))
				);
			} catch {
				return false;
			}
		})
	)
		throw usageError("Choose 1–8 explicit wss:// relays or loopback ws:// for tests.");
	if (options.watchProxy && !/^socks5h?:\/\/[a-zA-Z0-9.-]+:\d+$/.test(options.watchProxy))
		throw usageError("Use a socks5h://host:port proxy.");
	if (options.adapter && options.activityFile) throw usageError("Choose one activity source.");
	let signer: AgxSigner,
		read: () => Promise<Row[]>,
		close = async () => {};
	if (options.adapter) {
		// Only an operator-selected local module can provide a native signer and read the agent's database.
		const mod = await import(pathToFileURL(resolve(options.adapter)).href);
		signer = mod.signer;
		read = mod.readActivity;
		if (typeof read !== "function" || typeof signer?.getPublicKey !== "function")
			throw usageError("Adapter must export signer and readActivity().");
	} else {
		const profile = resolveProfileName(options.profile);
		const identity = loadIdentity(profile);
		signer = identity.signer;
		if (options.activityFile) {
			const path = options.activityFile;
			read = async () => exportedRows(path, owner).rows;
		} else {
			const view = createOutcomes({ outcomes: true }, profile, effectiveProfile(profile), identity)!;
			close = view.close;
			read = async () => {
				const feed = (await view.outcomes()).feeds[0];
				if (feed.sources.some((s) => s.state !== "ok")) throw Error("local read failed");
				return feed.rows;
			};
		}
	}
	if ((await signer.getPublicKey()) !== owner)
		throw usageError("Sender does not match --owner. No activity was sent.");
	const publish = publisher(signer, owner, to, relays, options.watchProxy);
	try {
		do {
			try {
				const rows = await read();
				if (!Array.isArray(rows) || rows.length > 50000) throw Error();
				if (options.dryRun) {
					const records = project(rows, owner, to).length;
					info("Preview only. " + records + " redacted records. No upload.");
					json({ dryRun: true, records });
					return;
				}
				const result = await publish(rows);
				if (result.changed)
					info(
						"Published " +
							result.records +
							" redacted records to " +
							result.accepted +
							"/" +
							relays.length +
							" relays. Delivery is unconfirmed.",
					);
				json(result);
			} catch {
				if (options.once || options.dryRun)
					throw usageError(
						"Sync failed. Check the source format, signer, record limit and relay connectivity.",
					);
				warn("Sync incomplete. Retrying in 60 seconds.");
			}
			if (options.once) return;
			await wait(60000);
		} while (true);
	} finally {
		await close();
	}
}
