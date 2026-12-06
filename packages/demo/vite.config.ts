import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { scramjetPath } from "@prismlab/core/path";
import { controllerPath } from "@prismlab/controller/path";

const hasCore = existsSync(join(scramjetPath, "scramjet-external.mjs"));
const hasController = existsSync(join(controllerPath, "controller-external.mjs"));
const hasUtils = existsSync(join(dirname(controllerPath), "..", "utils", "dist", "scramjet-utils.mjs"));

const targets = [
	...(existsSync(scramjetPath) ? [{ src: scramjetPath + "/*", dest: "scramjet" }] : []),
	...(existsSync(controllerPath) ? [{ src: controllerPath + "/*", dest: "controller" }] : []),
];

const missingRuntimePlugin = () => {
	const missing = new Set<string>([
		...(!hasCore ? ["@prismlab/core"] : []),
		...(!hasController ? ["@prismlab/controller"] : []),
		...(!hasUtils ? ["@prismlab/utils"] : []),
	]);
	return {
		name: "prismlab-missing-runtime-fallback",
		enforce: "pre" as const,
		resolveId(id: string) {
			if (missing.has(id)) return `\0virtual:${id}`;
		},
		load(id: string) {
			if (id === "\0virtual:@prismlab/core") {
				return "export const defaultConfigDev = {};";
			}
			if (id === "\0virtual:@prismlab/controller") {
				return `export class Controller { constructor() { throw new Error("Proxy runtime is not built yet."); } }`;
			}
			if (id === "\0virtual:@prismlab/utils") {
				return "export class UrlWatcherPlugin { constructor() {} }";
			}
		},
		transformIndexHtml(html: string) {
			let out = html;
			if (!existsSync(join(scramjetPath, "scramjet.js"))) {
				out = out.replace(/<script src="\/scramjet\/scramjet\.js"><\/script>\s*/g, "");
			}
			if (!existsSync(join(controllerPath, "controller.api.js"))) {
				out = out.replace(/<script src="\/controller\/controller\.api\.js"><\/script>\s*/g, "");
			}
			return out;
		},
	};
};

export default {
	plugins: [
		missingRuntimePlugin(),
		...(targets.length
			? [
					viteStaticCopy({
						structured: false,
						targets,
						watch: {
							reloadPageOnChange: true,
						},
					}),
				]
			: []),
	],
};
