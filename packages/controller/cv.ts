import { join } from "node:path";
import { definePackage } from "../cv/api.ts";
import { runRspack } from "../cv/rspack.ts";

export default definePackage(import.meta.dirname, {
	name: "controller",
	tasks: {
		build: {
			desc: "bundle the scramjet controller",
			deps: ["core:build"],
			inputs: [
				"src/**",
				"package.json",
				"tsconfig*.json",
				"../../rspack.config.ts",
			],
			outputs: [
				"dist/controller.api.js",
				"dist/controller-external.mjs",
				"dist/controller.sw.js",
				"dist/controller.inject.js",
				"dist/types/controller/src/typesEntry.d.ts",
			],
			run: async (ctx) => {
				await runRspack(
					join(ctx.dir, "../../rspack.config.ts"),
					["scramjet-controller"],
					{ mode: "production", log: ctx.log }
				);
				// Declarations for @prismlab/utils and other consumers. noEmitOnError is
				// off in tsconfig.types.json, so they are written even on type errors.
				await ctx.sh({ cwd: ctx.dir })`pnpm exec tsc -p tsconfig.types.json`;
			}
		},
	},
});
