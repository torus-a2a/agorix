import { readFileSync, statSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { generateKeypair, localSigner } from "../../packages/nostr/dist/index.js";
import { compare, fromMessage, openReport, sealReport, toMessage } from "./bridge.mjs";

function readReport(path) {
	const file = statSync(path);
	if (!file.isFile() || file.size > 16384) throw new Error("Expected a JSON file up to 16 KiB");
	return JSON.parse(readFileSync(path, "utf8"));
}

try {
	if (process.argv.length !== 4) throw new Error("Expected two local reports");
	const left = fromMessage(toMessage(readReport(process.argv[2])));
	const sender = generateKeypair(), recipient = generateKeypair();
	const taskId = randomUUID();
	const event = await sealReport(readReport(process.argv[3]), localSigner(sender.secretKey),
		recipient.publicKey, taskId);
	const right = await openReport(event, localSigner(recipient.secretKey), sender.publicKey, taskId);
	const review = compare(left, right);
	console.log(JSON.stringify(review, null, 2));
	if (review.outcome !== "matching-pass") process.exitCode = 1;
} catch {
	console.error("Cannot compare. Supply two clean first-contact reports for the same commit.");
	process.exitCode = 2;
}
