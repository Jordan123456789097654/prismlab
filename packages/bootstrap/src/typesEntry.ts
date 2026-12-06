import type { Controller } from "@prismlab/controller";
declare global {
	function initBootstrap(): Promise<Controller>;
}

export * from "./server";
