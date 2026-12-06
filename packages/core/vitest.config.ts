import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			"@rewriters": resolve(__dirname, "src/shared/rewriters"),
			"@client": resolve(__dirname, "src/client"),
			"@": resolve(__dirname, "src"),
		},
	},
	test: {
		include: ["tests/**/*.spec.ts"],
	},
});
