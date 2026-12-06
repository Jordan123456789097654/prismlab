// Fetches a web address on behalf of a client, with the blocklist, size cap, timeout,
// addon hooks, and manual redirect following (up to 10 hops; each hop re-checks the
// blocklist and private-address rules). Used by GET /api/v1/proxy.
import fs from "node:fs";
import dns from "node:dns/promises";
import net from "node:net";

// Headers that describe one connection, not the content. Must not be passed on.
const HOP_BY_HOP = new Set([
	"connection",
	"keep-alive",
	"proxy-authenticate",
	"proxy-authorization",
	"te",
	"trailer",
	"transfer-encoding",
	"upgrade",
	// fetch() already decoded the body, so these no longer describe what we send.
	"content-encoding",
	"content-length",
]);

// Safe client request headers to forward through the proxy. These describe content
// preferences and cache state, not identity or session state.
// accept-encoding is intentionally excluded: Node's fetch manages compression itself.
const SAFE_FORWARD = new Set([
	"accept",
	"accept-language",
	"cache-control",
	"if-modified-since",
	"if-none-match",
	"if-match",
	"if-unmodified-since",
	"range",
]);

const MAX_REDIRECTS = 10;

export class ProxyError extends Error {
	constructor(status, code, message) {
		super(message);
		this.status = status;
		this.code = code;
	}
}

export function loadBlocklist(file) {
	if (!file || file === "none" || !fs.existsSync(file)) return new Set();
	const set = new Set();
	for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
		const line = raw.trim().toLowerCase();
		if (!line || line.startsWith("#")) continue;
		set.add(line.replace(/^https?:\/\//, "").split("/")[0]);
	}
	return set;
}

// A domain blocks itself and all subdomains.
export function isBlocked(hostname, blocklist) {
	const host = hostname.toLowerCase();
	const parts = host.split(".");
	for (let i = 0; i < parts.length; i++) {
		if (blocklist.has(parts.slice(i).join("."))) return true;
	}
	return false;
}

const PRIVATE_V4 = [
	[0x7f000000, 8], // 127.0.0.0/8
	[0x0a000000, 8], // 10.0.0.0/8
	[0xac100000, 12], // 172.16.0.0/12
	[0xc0a80000, 16], // 192.168.0.0/16
	[0xa9fe0000, 16], // 169.254.0.0/16 (includes cloud metadata)
	[0x00000000, 8], // 0.0.0.0/8
];

function ipv4ToInt(ip) {
	return ip.split(".").reduce((acc, part) => ((acc << 8) + Number(part)) >>> 0, 0);
}

export function isPrivateAddress(ip) {
	const family = net.isIP(ip);
	if (family === 4) {
		const n = ipv4ToInt(ip);
		return PRIVATE_V4.some(([base, bits]) => {
			const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
			return (n & mask) === (base & mask);
		});
	}
	if (family === 6) {
		const lower = ip.toLowerCase();
		return lower === "::1" || lower === "::" || lower.startsWith("fc") || lower.startsWith("fd") || lower.startsWith("fe80");
	}
	return false;
}

export function parseTarget(raw) {
	if (!raw || typeof raw !== "string" || !raw.trim()) {
		throw new ProxyError(400, "missing_url", 'Missing "url" parameter.');
	}
	let url;
	try {
		url = new URL(raw);
	} catch {
		throw new ProxyError(400, "invalid_url", "That is not a valid web address.");
	}
	if (url.protocol !== "http:" && url.protocol !== "https:") {
		throw new ProxyError(400, "unsupported_protocol", "Only http and https addresses are allowed.");
	}
	return url;
}

// Throws private_address if block_private_addresses is on and the hostname resolves to a
// private or loopback address.
async function checkPrivate(hostname, settings) {
	if (!settings.block_private_addresses) return;
	const addrs = net.isIP(hostname) ? [{ address: hostname }] : await dns.lookup(hostname, { all: true }).catch(() => []);
	if (addrs.some((a) => isPrivateAddress(a.address))) {
		throw new ProxyError(403, "private_address", "Private network addresses are not allowed.");
	}
}

// Returns the subset of incoming headers that is safe to forward.
function pickSafeHeaders(incoming) {
	const out = {};
	for (const [k, v] of Object.entries(incoming || {})) {
		if (SAFE_FORWARD.has(k.toLowerCase())) out[k.toLowerCase()] = v;
	}
	return out;
}

// Reads the body while counting bytes. Throws payload_too_large once the cap is passed.
async function readCapped(response, maxBytes) {
	const chunks = [];
	let total = 0;
	for await (const chunk of response.body) {
		total += chunk.byteLength;
		if (total > maxBytes) throw new ProxyError(413, "payload_too_large", "The response is larger than the server allows.");
		chunks.push(Buffer.from(chunk));
	}
	return Buffer.concat(chunks);
}

export async function fetchThroughProxy({ rawUrl, settings, blocklist, addons, clientIp, clientHeaders }) {
	let url = parseTarget(rawUrl);

	// Initial blocklist and private-address checks.
	if (isBlocked(url.hostname, blocklist)) {
		throw new ProxyError(403, "blocked", "This site is on the blocklist.");
	}
	await checkPrivate(url.hostname, settings);

	// Build the outgoing request context. Addons may modify reqCtx.headers.
	const forwarded = pickSafeHeaders(clientHeaders);
	const reqCtx = {
		url: url.href,
		method: "GET",
		headers: { ...forwarded, "user-agent": "PrismLab" },
		clientIp,
	};
	const blockedByAddon = await addons.runHooks("request", reqCtx);
	if (blockedByAddon) throw new ProxyError(blockedByAddon.status ?? 403, "blocked", blockedByAddon.message ?? "Blocked by an addon.");

	const started = Date.now();
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), settings.timeout_seconds * 1000);

	let response;
	let hopCount = 0;

	try {
		// Follow redirects manually so we can re-check the blocklist and private-address
		// rules on every hop.
		while (true) {
			try {
				response = await fetch(url.href, {
					headers: reqCtx.headers,
					redirect: "manual",
					signal: controller.signal,
				});
			} catch (err) {
				if (err && err.name === "AbortError") throw new ProxyError(504, "upstream_timeout", "The site took too long to respond.");
				throw new ProxyError(502, "upstream_unreachable", "The site could not be reached.");
			}

			const status = response.status;
			if (status >= 300 && status < 400) {
				// Drain the redirect body so the connection is not left open.
				if (response.body) await response.body.cancel().catch(() => {});

				const location = response.headers.get("location");
				if (!location || !location.trim()) break; // No location → treat as final.

				hopCount++;
				if (hopCount > MAX_REDIRECTS) {
					throw new ProxyError(508, "too_many_redirects", `The site redirected more than ${MAX_REDIRECTS} times.`);
				}

				let nextUrl;
				try {
					nextUrl = new URL(location, url.href);
				} catch {
					throw new ProxyError(502, "upstream_unreachable", "The site returned an invalid redirect location.");
				}

				if (nextUrl.protocol !== "http:" && nextUrl.protocol !== "https:") {
					throw new ProxyError(400, "unsupported_protocol", "Only http and https redirect targets are allowed.");
				}

				// Re-check every security rule on the redirect target.
				if (isBlocked(nextUrl.hostname, blocklist)) {
					throw new ProxyError(403, "blocked", "A redirect target is on the blocklist.");
				}
				await checkPrivate(nextUrl.hostname, settings);

				url = nextUrl;
				reqCtx.url = url.href;
				continue;
			}

			break; // Non-redirect status: this is the final response.
		}

		// Read and cap the response body.
		const declared = Number(response.headers.get("content-length") || 0);
		const maxBytes = settings.max_response_mb * 1024 * 1024;
		if (declared > maxBytes) throw new ProxyError(413, "payload_too_large", "The response is larger than the server allows.");
		const body = await readCapped(response, maxBytes);

		// Strip hop-by-hop headers from the upstream response.
		const headers = {};
		for (const [k, v] of response.headers) {
			if (!HOP_BY_HOP.has(k.toLowerCase())) headers[k.toLowerCase()] = v;
		}

		const resCtx = { status: response.status, headers, body, url: url.href };
		await addons.runHooks("response", resCtx);

		// Apply HTML rewrite hooks only when at least one is registered.
		if (addons.hooks.rewriteHtml.length > 0) {
			const ct = (resCtx.headers["content-type"] || "").toLowerCase();
			if (ct.includes("text/html")) {
				const htmlStr = resCtx.body.toString("utf8");
				const rewritten = await addons.applyRewriteHtml(htmlStr);
				resCtx.body = Buffer.from(rewritten, "utf8");
			}
		}

		const changed = [...new Set(addons.hooks.response.map((h) => h.addon))].join(",");
		return {
			status: resCtx.status,
			headers: {
				...resCtx.headers,
				"x-prism-url": url.href,
				"x-prism-addons": changed,
				"x-prism-duration-ms": String(Date.now() - started),
			},
			body: resCtx.body,
		};
	} finally {
		clearTimeout(timer);
	}
}
