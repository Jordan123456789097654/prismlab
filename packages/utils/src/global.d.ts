import type * as ScramjetController from "@prismlab/controller";

declare global {
	const $scramjet: typeof import("@prismlab/core");
	const $scramjetController: typeof ScramjetController;
}

export {};
