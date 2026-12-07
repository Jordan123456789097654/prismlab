// JSON API under /api/v1. The API is open: no keys. Rate limits apply to every request.
import { publicConfig } from "./config.js";
import { fetchThroughProxy, ProxyError } from "./proxy.js";

export const API_VERSION = "1.0.0";
const API = "/api/v1";

export function createApi({ settings, addons, blocklist, log, limiter, startedAt, version, port, updateChecker }) {
	const apiLog = log.child("api");

	function send(res, status, body, extraHeaders = {}) {
		const json = JSON.stringify(body);
		res.writeHead(status, {
			"content-type": "application/json; charset=utf-8",
			"cache-control": "no-store",
			...extraHeaders,
		});
		res.end(json);
	}

	function fail(res, status, code, message, extra = {}) {
		send(res, status, { error: { code, message } }, extra);
	}

	function rateHeaders(rate) {
		return {
			"x-ratelimit-limit": String(rate.limit),
			"x-ratelimit-remaining": String(rate.remaining),
			"x-ratelimit-reset": String(rate.resetSeconds),
		};
	}

	// Returns true when the request was handled (rate limited).
	function applyRateLimit(req, res) {
		const rate = limiter.check(req.clientIp);
		const headers = rateHeaders(rate);
		if (!rate.allowed) {
			fail(res, 429, "rate_limited", `Too many requests. Try again in ${rate.resetSeconds} seconds.`, {
				...headers,
				"retry-after": String(rate.resetSeconds),
			});
			return false;
		}
		Object.assign(res.extraHeaders, headers);
		return true;
	}

	async function handle(req, res, url) {
		if (!applyRateLimit(req, res)) return;
		const path = url.pathname.slice(API.length) || "/";
		const method = req.method;

		// ── GET /status ──────────────────────────────────────────────────────────
		if (path === "/status") {
			if (method !== "GET") return fail(res, 405, "method_not_allowed", "Use GET for this endpoint.", { ...res.extraHeaders, allow: "GET" });
			const list = addons.list();
			return send(res, 200, {
				ok: true,
				version,
				api_version: "v1",
				uptime_seconds: Math.floor((Date.now() - startedAt) / 1000),
				addons_loaded: list.filter((a) => a.status === "loaded").length,
				addons_failed: list.filter((a) => a.status === "failed").length,
				limits: {
					rate_limit_per_minute: settings.rate_limit_per_minute,
					max_connections_per_ip: settings.max_connections_per_ip,
					max_response_bytes: settings.max_response_mb * 1024 * 1024,
					timeout_seconds: settings.timeout_seconds,
				},
				log_level: settings.log_level,
				port,
				update: updateChecker ? updateChecker.getStatus() : undefined,
			}, res.extraHeaders);
		}

		// ── GET /config ───────────────────────────────────────────────────────────
		if (path === "/config") {
			if (method !== "GET") return fail(res, 405, "method_not_allowed", "Use GET for this endpoint.", { ...res.extraHeaders, allow: "GET" });
			return send(res, 200, { ...publicConfig(settings), blocklist: settings.blocklist, blocklist_entries: blocklist.size }, res.extraHeaders);
		}

		// ── GET /addons ───────────────────────────────────────────────────────────
		if (path === "/addons") {
			if (method !== "GET") return fail(res, 405, "method_not_allowed", "Use GET for this endpoint.", { ...res.extraHeaders, allow: "GET" });
			return send(res, 200, { addons: addons.list() }, res.extraHeaders);
		}

		// ── GET /addons/ui ────────────────────────────────────────────────────────
		if (path === "/addons/ui") {
			if (method !== "GET") return fail(res, 405, "method_not_allowed", "Use GET for this endpoint.", { ...res.extraHeaders, allow: "GET" });
			return send(res, 200, addons.getDemoUi(), res.extraHeaders);
		}

		// ── POST /addons/:id/enable|disable ───────────────────────────────────────
		const toggle = path.match(/^\/addons\/([a-zA-Z0-9._-]+)\/(enable|disable)$/);
		if (toggle) {
			if (method !== "POST") return fail(res, 405, "method_not_allowed", "Use POST to enable or disable an addon.", { ...res.extraHeaders, allow: "POST" });
			const [, id, action] = toggle;
			const result = addons.setEnabled(id, action === "enable");
			if (result.error === "not_found") return fail(res, 404, "not_found", `No addon named "${id}".`, res.extraHeaders);
			if (result.error === "conflict") return fail(res, 409, "conflict", `Addon "${id}" failed to load and cannot be ${action}d.`, res.extraHeaders);
			apiLog.info(`addon ${id} ${action}d`);
			return send(res, 200, result, res.extraHeaders);
		}

		// ── GET /proxy ────────────────────────────────────────────────────────────
		if (path === "/proxy") {
			if (method !== "GET") return fail(res, 405, "method_not_allowed", "Use GET for this endpoint.", { ...res.extraHeaders, allow: "GET" });
			try {
				const result = await fetchThroughProxy({
					rawUrl: url.searchParams.get("url"),
					settings,
					blocklist,
					addons,
					clientIp: req.clientIp,
					clientHeaders: req.headers,
				});
				if (settings.log_level === "full") apiLog.info(`${req.clientIp} GET ${url.searchParams.get("url")} ${result.status} ${result.body.length} B`);
				else if (settings.log_level === "basic") apiLog.info(`GET proxy ${result.status} ${result.body.length} B`);
				res.writeHead(result.status, { ...result.headers, ...res.extraHeaders });
				res.end(result.body);
				return;
			} catch (err) {
				if (err instanceof ProxyError) return fail(res, err.status, err.code, err.message, res.extraHeaders);
				apiLog.error("proxy error:", err && err.message ? err.message : err);
				return fail(res, 500, "internal_error", "Something went wrong on the server.", res.extraHeaders);
			}
		}

		// ── Addon-registered routes ───────────────────────────────────────────────
		// Routes registered with prism.server.route() may appear under any path prefix.
		// Check the path first (regardless of method) so wrong-method gets 405, not 404.
		for (const r of addons.routes) {
			if (url.pathname === r.path) {
				if (r.method !== method) {
					return fail(res, 405, "method_not_allowed", `Use ${r.method} for this endpoint.`, { ...res.extraHeaders, allow: r.method });
				}
				if (!r.entry.enabled) {
					return fail(res, 404, "addon_disabled", "This addon route is not available because the addon is disabled.", res.extraHeaders);
				}
				try {
					await r.handler(req, res);
					return;
				} catch (err) {
					apiLog.error(`[${r.addon}] route error: ${err && err.message ? err.message : err}`);
					return fail(res, 500, "addon_failed", "An addon failed on this request.", res.extraHeaders);
				}
			}
		}

		return fail(res, 404, "not_found", `No API endpoint at ${method} ${url.pathname}.`, res.extraHeaders);
	}

	return { handle, applyRateLimit };
}
