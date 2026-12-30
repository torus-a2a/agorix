import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Resolve the sibling AGX packages from source, as packages/cli does, so unit
 * tests run without `pnpm build` first.
 */
export default defineConfig({
	resolve: {
		alias: [
			{
				find: "@alienet/protocol",
				replacement: fileURLToPath(new URL("../../packages/core/src/index.ts", import.meta.url)),
			},
			{
				find: "@alienet/nostr",
				replacement: fileURLToPath(new URL("../../packages/nostr/src/index.ts", import.meta.url)),
			},
		],
	},
});
