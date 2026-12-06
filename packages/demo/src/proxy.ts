// Thin wrapper around the PrismLab controller. Lazy so the UI shell works even if the proxy is not ready.
import LibcurlClient from "@mercuryworkshop/libcurl-transport";
import { Controller } from "@prismlab/controller";
import { defaultConfigDev } from "@prismlab/core";
import { UrlWatcherPlugin } from "@prismlab/utils";

export type ProxyFrame = { go(url: string): void; reload(): void };

let controller: any = null;
let starting: Promise<void> | null = null;

function wispUrl(): string {
	const fromEnv = (import.meta as any).env?.VITE_WISP_URL as string | undefined;
	if (fromEnv) return fromEnv;
	return `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/wisp/`;
}

export function startProxy(): Promise<void> {
	starting ??= (async () => {
		if (!("serviceWorker" in navigator)) throw new Error("Service workers are not available in this browser.");
		const reg = await navigator.serviceWorker.register("./sw.js");
		if (!navigator.serviceWorker.controller) {
			await Promise.race([
				navigator.serviceWorker.ready,
				new Promise((r) => setTimeout(r, 10000)),
			]);
		}
		const sw = navigator.serviceWorker.controller ?? reg.active;
		if (!sw) throw new Error("The service worker did not start.");
		controller = new Controller({
			serviceworker: sw,
			transport: new LibcurlClient({ wisp: wispUrl() }),
			scramjetConfig: defaultConfigDev,
		});
		await controller.wait();
	})();
	starting.catch(() => (starting = null)); // allow "Try again" to retry
	return starting;
}

export async function createFrame(el: HTMLIFrameElement, onUrl: (u: string) => void): Promise<ProxyFrame> {
	await startProxy();
	return controller.createFrame(el, { plugins: [new UrlWatcherPlugin((u: string) => onUrl(u))] });
}
