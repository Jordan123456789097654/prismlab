import type * as PrismlabController from "@prismlab/controller";

declare global {
	const $scramjet: typeof import("@prismlab/core");
	const $prismlabController: typeof PrismlabController;
}

export {};
