import { KvStore } from "./idb";
import { SW_STATE_KEY, STATE_STORE_NAME, CONTROLLER_DB_NAME } from "./names";

export type TabRecord = { id: string; prefix: string };

export type SwPersistedState = {
	version: 1;
	prefixes: string[];
	tabs: TabRecord[];
};

const EMPTY: SwPersistedState = { version: 1, prefixes: [], tabs: [] };

function sanitize(value: unknown): SwPersistedState {
	if (typeof value !== "object" || value === null) return { ...EMPTY, prefixes: [], tabs: [] };
	const v = value as Partial<SwPersistedState>;
	return {
		version: 1,
		prefixes: Array.isArray(v.prefixes)
			? v.prefixes.filter((p): p is string => typeof p === "string")
			: [],
		tabs: Array.isArray(v.tabs)
			? v.tabs.filter(
					(t): t is TabRecord =>
						!!t && typeof t.id === "string" && typeof t.prefix === "string"
				)
			: [],
	};
}

/**
 * Controller state kept in IndexedDB. The browser may stop the service worker
 * at any time; a fresh worker calls `load()` and has the prefixes and tab
 * registry back immediately, without messaging any page.
 */
export class SwStateStore {
	private kv: KvStore;

	constructor(factory: IDBFactory, dbName = CONTROLLER_DB_NAME) {
		this.kv = new KvStore(factory, dbName, STATE_STORE_NAME);
	}

	async load(): Promise<SwPersistedState> {
		return sanitize(await this.kv.get(SW_STATE_KEY));
	}

	async rememberPrefix(prefix: string): Promise<SwPersistedState> {
		const next = await this.kv.update<SwPersistedState>(SW_STATE_KEY, (cur) => {
			const s = sanitize(cur);
			if (prefix && !s.prefixes.includes(prefix)) s.prefixes.push(prefix);
			s.prefixes.sort((a, b) => b.length - a.length); // longest first
			return s;
		});
		return next;
	}

	async registerTab(tab: TabRecord): Promise<SwPersistedState> {
		return this.kv.update<SwPersistedState>(SW_STATE_KEY, (cur) => {
			const s = sanitize(cur);
			s.tabs = s.tabs.filter((t) => t.id !== tab.id);
			s.tabs.push({ id: tab.id, prefix: tab.prefix });
			return s;
		});
	}

	async forgetTab(id: string): Promise<SwPersistedState> {
		return this.kv.update<SwPersistedState>(SW_STATE_KEY, (cur) => {
			const s = sanitize(cur);
			s.tabs = s.tabs.filter((t) => t.id !== id);
			return s;
		});
	}

	close() {
		return this.kv.close();
	}
}

/** In-memory routing view rebuilt from persisted state. */
export class SwRouter {
	prefixes: string[] = [];
	tabs = new Map<string, string>();
	loaded = false;

	constructor(private store: SwStateStore) {}

	/** Called on worker start. Resumes from IndexedDB, never from the page. */
	async resume(): Promise<void> {
		const s = await this.store.load();
		this.prefixes = [...s.prefixes];
		this.tabs = new Map(s.tabs.map((t) => [t.id, t.prefix]));
		this.loaded = true;
	}

	async register(tab: TabRecord, basePrefix?: string): Promise<void> {
		if (basePrefix) await this.store.rememberPrefix(basePrefix);
		await this.store.registerTab(tab);
		await this.resume();
	}

	/** Tab id owning this pathname, or null if it is not a proxied path. */
	tabIdFromPath(pathname: string): string | null {
		const prefix = this.prefixes.find((p) => pathname.startsWith(p));
		if (!prefix) return null;
		return pathname.slice(prefix.length).split("/")[0] || null;
	}

	/** Until state is loaded claim everything (respondWith must be synchronous). */
	shouldRoute(pathname: string): boolean {
		if (!this.loaded) return true;
		return this.tabIdFromPath(pathname) !== null;
	}
}
