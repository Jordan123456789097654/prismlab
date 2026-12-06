// Address bar parsing. Pure: no DOM access.

export type SearchEngine = "duckduckgo" | "google" | "bing";

export const SEARCH_ENGINES: Record<SearchEngine, { label: string; url: string }> = {
	duckduckgo: { label: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
	google: { label: "Google", url: "https://www.google.com/search?q=" },
	bing: { label: "Bing", url: "https://www.bing.com/search?q=" },
};

export const DEFAULT_ENGINE: SearchEngine = "duckduckgo";

export type Resolved =
	| { kind: "empty" }
	| { kind: "url"; url: string }
	| { kind: "search"; url: string; query: string };

export function isSearchEngine(v: unknown): v is SearchEngine {
	return typeof v === "string" && Object.prototype.hasOwnProperty.call(SEARCH_ENGINES, v);
}

export function searchUrl(query: string, engine: SearchEngine): string {
	const e = isSearchEngine(engine) ? engine : DEFAULT_ENGINE;
	return SEARCH_ENGINES[e].url + encodeURIComponent(query);
}

const HTTP_URL = /^https?:\/\/\S+$/i;
// host[:port][/path] with a dot (or localhost / IPv4), no spaces, no other scheme.
const HOST_LIKE = /^(?:localhost|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}|\d{1,3}(?:\.\d{1,3}){3})(?::\d{1,5})?(?:[/?#]\S*)?$/i;

/**
 * Decide what the user typed:
 *  - a full http/https URL loads directly;
 *  - a bare domain such as "example.com/path" gets https:// added;
 *  - everything else (plain words, other schemes) is a search.
 */
export function resolveInput(input: string, engine: SearchEngine = DEFAULT_ENGINE): Resolved {
	const text = (input ?? "").trim();
	if (!text) return { kind: "empty" };

	if (HTTP_URL.test(text)) {
		try {
			return { kind: "url", url: new URL(text).href };
		} catch {
			return { kind: "search", query: text, url: searchUrl(text, engine) };
		}
	}
	if (HOST_LIKE.test(text)) {
		try {
			return { kind: "url", url: new URL("https://" + text).href };
		} catch {
			/* fall through to search */
		}
	}
	return { kind: "search", query: text, url: searchUrl(text, engine) };
}

/** Internal pages use a pseudo scheme so they can share the history stack. */
export const INTERNAL_NEWTAB = "prismlab:newtab";
export const INTERNAL_SETTINGS = "prismlab:settings";

export function isInternal(url: string): boolean {
	return url === INTERNAL_NEWTAB || url === INTERNAL_SETTINGS;
}

/** Text shown in the address bar for an entry (internal pages show nothing). */
export function displayUrl(url: string): string {
	return isInternal(url) ? "" : url;
}
