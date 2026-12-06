import { viteStaticCopy } from "vite-plugin-static-copy";
import { scramjetPath } from "@prismlab/core/path";
import { controllerPath } from "@prismlab/controller/path"

export default {
	plugins: [
		viteStaticCopy({
			structured: false,
			targets: [
				{
					src: scramjetPath + "/*",
					dest: "scramjet",
				},
				{
					src: controllerPath + "/*",
					dest: "controller",
				},
			],
			watch: {
				reloadPageOnChange: true,
			},
		}),
	],
};
