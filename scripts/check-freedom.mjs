// Run only known local tools. Task packets supply criteria, never commands.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => JSON.parse(readFileSync(path, "utf8"));
const packet = read(join(root, "conformance/packets/first-contact.json"));

function git(...args) {
	const r = spawnSync("git", args, { cwd: root, encoding: "utf8" });
	return r.status === 0 ? r.stdout.trim() : null;
}

function run(pkg, name, args) {
	const cwd = join(root, "packages", pkg);
	const manifest = join(cwd, "node_modules", name, "package.json");
	const bin = join(dirname(manifest), read(manifest).bin[name]);
	const r = spawnSync(process.execPath, [bin, ...args], {
		cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"],
	});
	if (r.error) throw r.error;
	return r;
}

const receipt = {
	packet: packet.id,
	commit: git("rev-parse", "--verify", "HEAD"),
	clean: git("status", "--porcelain") === "",
	node: process.version,
	evidence: "local-self-report",
	network: "simulated-relays",
	cases: Object.fromEntries(Object.keys(packet.acceptance).map(id => [id, "missing"])),
	passed: false,
};

try {
	// Nostr resolves core from dist. Always rebuild to avoid stale results.
	const build = run("core", "tsup", []);
	if (build.status !== 0) {
		console.error(build.stdout);
		throw new Error("Core build failed");
	}
	const tests = run("nostr", "vitest", ["run", "src/freedom.test.ts", "--reporter=json"]);
	const report = JSON.parse(tests.stdout);
	const seen = new Set();
	for (const suite of report.testResults) {
		for (const test of suite.assertionResults) {
			const id = test.title.split(":")[0];
			if (!Object.hasOwn(receipt.cases, id) || seen.has(id)) {
				throw new Error("Unexpected or duplicate case ID");
			}
			seen.add(id);
			receipt.cases[id] = test.status;
			if (test.status !== "passed") console.error(test.title, ...test.failureMessages);
		}
	}
	receipt.passed = tests.status === 0 && report.success === true && seen.size > 0 &&
		Object.values(receipt.cases).every(status => status === "passed");
} catch (error) {
	console.error(error.message);
}
console.log(JSON.stringify(receipt, null, 2));
if (!receipt.passed) process.exitCode = 1;
