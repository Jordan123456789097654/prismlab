import { describe, expect, it } from "vitest";
import { SwRouter, SwStateStore } from "../src/sw-state";
import { PREFIX } from "../../core/src/shared/url-prefix";

/**
 * Minimal in-memory IDBFactory so tests can simulate a service worker restart
 * against persistent storage without external dependencies.
 */
function createMemoryIdbFactory(): IDBFactory {
	const dbs = new Map<string, Map<string, Map<IDBValidKey, unknown>>>();

	function makeRequest<T>(run: () => T, onDone?: () => void): IDBRequest<T> {
		const req: any = {
			result: undefined,
			error: null,
			onsuccess: null,
			onerror: null,
		};
		queueMicrotask(() => {
			try {
				req.result = run();
				req.onsuccess?.({ target: req });
			} catch (err) {
				req.error = err;
				req.onerror?.({ target: req });
			} finally {
				onDone?.();
			}
		});
		return req as IDBRequest<T>;
	}

	return {
		open(name: string) {
			const req: any = {
				result: undefined,
				error: null,
				onsuccess: null,
				onerror: null,
				onupgradeneeded: null,
			};
			queueMicrotask(() => {
				let stores = dbs.get(name);
				const isNew = !stores;
				if (!stores) {
					stores = new Map();
					dbs.set(name, stores);
				}

				const db: any = {
					objectStoreNames: {
						contains: (storeName: string) => stores!.has(storeName),
					},
					createObjectStore: (storeName: string) => {
						if (!stores!.has(storeName)) stores!.set(storeName, new Map());
						return {};
					},
					transaction: (storeName: string) => {
						let pendingOps = 0;
						let completed = false;
						const tx: any = {
							error: null,
							oncomplete: null,
							onabort: null,
							onerror: null,
							objectStore: () => {
								const map = stores!.get(storeName)!;
								const runOp = <T>(fn: () => T) => {
									pendingOps++;
									return makeRequest(fn, () => {
										pendingOps--;
										maybeComplete();
									});
								};
								return {
									get: (key: IDBValidKey) =>
										runOp(() => {
											const val = map.get(key);
											return val === undefined ? undefined : structuredClone(val);
										}),
									put: (val: unknown, key: IDBValidKey) =>
										runOp(() => {
											map.set(key, structuredClone(val));
											return key;
										}),
								};
							},
						};
						const maybeComplete = () => {
							queueMicrotask(() => {
								if (!completed && pendingOps === 0) {
									completed = true;
									tx.oncomplete?.({ target: tx });
								}
							});
						};
						maybeComplete();
						return tx;
					},
					close: () => {},
				};

				req.result = db;
				if (isNew) {
					req.onupgradeneeded?.({ target: req });
				}
				req.onsuccess?.({ target: req });
			});
			return req as IDBOpenDBRequest;
		},
	} as unknown as IDBFactory;
}

describe("SwStateStore and SwRouter revival", () => {
	it("resumes prefixes and tab registry from IndexedDB after worker restart without asking the page", async () => {
		const idb = createMemoryIdbFactory();
		const controllerPrefix = `${PREFIX}ctrl1/`;
		const tabPrefix = `${controllerPrefix}tab1/`;

		// Worker instance 1 registers a prefix and tab, then shuts down.
		const store1 = new SwStateStore(idb);
		const router1 = new SwRouter(store1);
		await router1.register({ id: "tab1", prefix: tabPrefix }, controllerPrefix);
		await store1.close();

		// Worker instance 2 starts fresh with no in-memory state and no page messaging.
		const store2 = new SwStateStore(idb);
		const router2 = new SwRouter(store2);
		expect(router2.loaded).toBe(false);

		await router2.resume();

		expect(router2.loaded).toBe(true);
		expect(router2.prefixes).toEqual([controllerPrefix]);
		expect(router2.tabs.get("tab1")).toBe(tabPrefix);
		expect(router2.tabIdFromPath(`${tabPrefix}https://example.com`)).toBe(
			"tab1"
		);
		expect(router2.shouldRoute(`${tabPrefix}https://example.com`)).toBe(true);
		expect(router2.shouldRoute("/unproxied/asset.js")).toBe(false);
		await store2.close();
	});
});
