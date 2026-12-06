import { describe, expect, it } from "vitest";
import { installWorkerProxy, rewriteWorkerUrl } from "../src/worker-url";
import { PREFIX } from "../../core/src/shared/url-prefix";

describe("worker-url", () => {
	const opts = {
		prefix: `${PREFIX}ctrl/tab/`,
		encode: (url: string) => encodeURIComponent(url),
		base: "https://example.com/app/index.html",
	};

	it("rewrites relative and absolute worker URLs with the PrismLab prefix", () => {
		expect(rewriteWorkerUrl("./worker.js", opts)).toBe(
			`${PREFIX}ctrl/tab/${encodeURIComponent("https://example.com/app/worker.js")}`
		);
		expect(rewriteWorkerUrl("https://cdn.example.com/w.js", opts)).toBe(
			`${PREFIX}ctrl/tab/${encodeURIComponent("https://cdn.example.com/w.js")}`
		);
	});

	it("leaves blob:, data:, and already-prefixed URLs untouched", () => {
		expect(rewriteWorkerUrl("blob:https://example.com/123", opts)).toBe(
			"blob:https://example.com/123"
		);
		expect(rewriteWorkerUrl("data:text/javascript,1", opts)).toBe(
			"data:text/javascript,1"
		);
		const already = `https://example.com${PREFIX}ctrl/tab/https%3A%2F%2Fexample.com%2Fw.js`;
		expect(rewriteWorkerUrl(already, opts)).toBe(already);
	});

	it("proxies new Worker(url) on scope and restores original on cleanup", () => {
		const calls: Array<{ url: string | URL; options?: WorkerOptions }> = [];
		class MockWorker {
			constructor(url: string | URL, options?: WorkerOptions) {
				calls.push({ url, options });
			}
		}

		const scope = { Worker: MockWorker as unknown as typeof Worker };
		const restore = installWorkerProxy(scope, opts);

		new scope.Worker("./worker.js", { type: "module" });
		expect(calls).toHaveLength(1);
		expect(calls[0].url).toBe(
			`${PREFIX}ctrl/tab/${encodeURIComponent("https://example.com/app/worker.js")}`
		);
		expect(calls[0].options).toEqual({ type: "module" });

		restore();
		expect(scope.Worker).toBe(MockWorker);
	});
});
