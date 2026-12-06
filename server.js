// PrismLab production server.
//   node server.js
// Reads prismlab.config.txt, loads addons/, serves the demo, the JSON API under /api/v1,
// and the Wisp transport at /wisp/.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig, ConfigError } from "./server/config.js";
import { AddonHost } from "./server/addons.js";
import { loadBlocklist } from "./server/proxy.js";
import { createLimiter } from "./server/limits.js";
import { createApi } from "./server/api.js";
import { createLogger } from "./server/log.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
process.chdir(ROOT);

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const VERSION = pkg.version || "0.0.0";

let config;
try {
	config = loadConfig("prismlab.config.txt");
} catch (err) {
	if (err instanceof ConfigError) {
		console.error(`Config error: ${err.message}`);
		process.exit(1);
	}
	throw err;
}
const { settings, addons: addonSettings } = config;
const log = createLogger(settings.log_level);

const blocklist = loadBlocklist(settings.blocklist);
const limiter = createLimiter({ perMinute: settings.rate_limit_per_minute, maxConnections: settings.max_connections_per_ip });
const addonOrder = settings.addon_order ? settings.addon_order.split(",").map((s) => s.trim()).filter(Boolean) : [];
const addons = new AddonHost({ dir: path.resolve(settings.addons_dir), order: addonOrder, settings: addonSettings, log });
await addons.loadAll();

const startedAt = Date.now();
const api = createApi({ settings, addons, blocklist, log, limiter, startedAt, version: VERSION, port: settings.port });

const DEMO_DIR = path.join(ROOT, "packages", "demo", "dist");
const MIME = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".mjs": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".svg": "image/svg+xml",
	".png": "image/png",
	".jpg": "image/jpeg",
	".ico": "image/x-icon",
	".wasm": "application/wasm",
	".txt": "text/plain; charset=utf-8",
};

function serveDemo(req, res, pathname) {
	if (!settings.demo_enabled) return false;
	if (!fs.existsSync(DEMO_DIR)) {
		res.writeHead(503, { "content-type": "text/html; charset=utf-8" });
		res.end("<h1>PrismLab demo not built</h1><p>Run <code>./cv build</code> first. The API still works under <code>/api/v1</code>.</p>");
		return true;
	}
	const rel = pathname === "/" ? "index.html" : decodeURIComponent(pathname.slice(1));
	const file = path.normalize(path.join(DEMO_DIR, rel));
	if (!file.startsWith(DEMO_DIR)) {
		res.writeHead(400);
		res.end("bad path");
		return true;
	}
	if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
	res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream", "cache-control": "no-cache" });
	fs.createReadStream(file).pipe(res);
	return true;
}

const server = http.createServer(async (req, res) => {
	const ip = req.socket.remoteAddress || "unknown";
	req.clientIp = ip;
	res.extraHeaders = {};
	const url = new URL(req.url, "http://prismlab.local");

	if (!limiter.acquire(ip)) {
		res.writeHead(429, { "content-type": "application/json", "retry-after": "5" });
		res.end(JSON.stringify({ error: { code: "too_many_connections", message: "Too many open connections from this address." } }));
		return;
	}
	let released = false;
	const release = () => {
		if (!released) {
			released = true;
			limiter.release(ip);
		}
	};
	res.on("finish", release);
	res.on("close", release);

	try {
		if (url.pathname === "/api/v1" || url.pathname.startsWith("/api/v1/")) {
			if (!settings.api_enabled) {
				res.writeHead(404, { "content-type": "application/json" });
				return res.end(JSON.stringify({ error: { code: "not_found", message: "The API is turned off in the config." } }));
			}
			return await api.handle(req, res, url);
		}
		if (url.pathname.startsWith("/addons/")) {
			for (const r of addons.routes) {
				if (url.pathname === r.path) {
					if (r.method !== req.method) {
						res.writeHead(405, { "content-type": "application/json", allow: r.method });
						return res.end(JSON.stringify({ error: { code: "method_not_allowed", message: `Use ${r.method} for this endpoint.` } }));
					}
					if (!r.entry.enabled) {
						res.writeHead(404, { "content-type": "application/json" });
						return res.end(JSON.stringify({ error: { code: "addon_disabled", message: "This addon route is not available because the addon is disabled." } }));
					}
					try {
						return await r.handler(req, res);
					} catch (err) {
						log.error(`[${r.addon}] route error:`, err && err.message ? err.message : err);
						if (!res.headersSent) {
							res.writeHead(500, { "content-type": "application/json" });
							res.end(JSON.stringify({ error: { code: "addon_failed", message: "An addon failed on this request." } }));
						}
						return;
					}
				}
			}
			res.writeHead(404, { "content-type": "application/json" });
			return res.end(JSON.stringify({ error: { code: "not_found", message: "No addon route at this path." } }));
		}
		if (serveDemo(req, res, url.pathname)) return;
		res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
		res.end("Not found");
	} catch (err) {
		log.error("request error:", err && err.message ? err.message : err);
		if (!res.headersSent) res.writeHead(500, { "content-type": "text/plain" });
		res.end("Server error");
	}
});

// Wisp transport: tunnels TCP/UDP streams over WebSockets for the browser demo.
let wispAttached = false;
try {
	const { server: wisp } = await import("@mercuryworkshop/wisp-js/server");
	wisp.options.allow_private_ips = settings.block_private_addresses ? false : true;
	wisp.options.allow_loopback_ips = settings.block_private_addresses ? false : true;
	server.on("upgrade", (req, socket, head) => {
		if (req.url.startsWith("/wisp/")) wisp.routeRequest(req, socket, head);
		else socket.destroy();
	});
	wispAttached = true;
} catch (err) {
	log.error("Wisp transport not available (run pnpm install):", err && err.message ? err.message : err);
}

server.listen(settings.port, settings.host, async () => {
	log.info(`PrismLab ${VERSION} listening on http://${settings.host}:${settings.port}`);
	log.info(`Limits: ${settings.rate_limit_per_minute} requests/min per IP, ${settings.max_response_mb} MB response cap, ${settings.timeout_seconds} s timeout`);
	log.info(`Blocklist: ${blocklist.size} domain(s). Wisp: ${wispAttached ? "on" : "off"}. Private addresses blocked: ${settings.block_private_addresses ? "yes" : "no"}`);
	await addons.runStart({ port: settings.port, version: VERSION });
});

async function shutdown() {
	log.info("Shutting down");
	await addons.runStop();
	server.close(() => process.exit(0));
	setTimeout(() => process.exit(0), 5000).unref();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
