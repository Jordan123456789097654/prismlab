// Demo settings. Only theme and search engine are stored. No bookmarks, no browsing history.
import { DEFAULT_ENGINE, isSearchEngine, type SearchEngine } from "./logic/address.ts";

export type Theme = "dark" | "light" | "system";
export type Settings = { theme: Theme; engine: SearchEngine };

const KEY = "prismlab-demo-settings";
const DEFAULTS: Settings = { theme: "dark", engine: DEFAULT_ENGINE };

export function loadSettings(): Settings {
	try {
		const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
		return {
			theme: ["dark", "light", "system"].includes(raw.theme) ? raw.theme : DEFAULTS.theme,
			engine: isSearchEngine(raw.engine) ? raw.engine : DEFAULTS.engine,
		};
	} catch {
		return { ...DEFAULTS };
	}
}

export function saveSettings(s: Settings): void {
	try {
		localStorage.setItem(KEY, JSON.stringify(s));
	} catch {
		/* storage unavailable: settings last for this session only */
	}
}

export function applyTheme(theme: Theme): void {
	const dark = theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
	document.documentElement.dataset.theme = dark ? "dark" : "light";
}

/** Clears cookies and the demo's own state (settings, session data, caches). */
export async function clearAllData(): Promise<void> {
	for (const c of document.cookie.split(";")) {
		const name = c.split("=")[0].trim();
		if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
	}
	try {
		localStorage.clear();
		sessionStorage.clear();
	} catch {
		/* ignore */
	}
	try {
		if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k);
	} catch {
		/* ignore */
	}
	try {
		const dbs = (indexedDB as any).databases ? await (indexedDB as any).databases() : [];
		for (const d of dbs) if (d.name) indexedDB.deleteDatabase(d.name);
	} catch {
		/* ignore */
	}
}
