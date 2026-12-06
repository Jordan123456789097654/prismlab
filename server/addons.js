// Loads addons from the addons/ folder. Each addon is one .js file with a header comment:
//   /*
//    * name: My addon
//    * description: What it does.
//    * version: 1.0.0
//    */
// and a default export: export default function (prism) { ... }
//
// Addons are loaded in alphabetical order unless addon_order is set.
// A broken addon is skipped and logged. The others still load.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function parseHeader(source) {
	const m = source.match(/^\s*\/\*([\s\S]*?)\*\//);
	if (!m) return null;
	const fields = {};
	for (const line of m[1].split(/\r?\n/)) {
		const kv = line.replace(/^\s*\*?\s?/, "").match(/^([a-z_]+)\s*:\s*(.+)$/i);
		if (kv) fields[kv[1].toLowerCase()] = kv[2].trim();
	}
	return fields;
}

export class AddonHost {
	constructor({ dir, order, settings, log }) {
		this.dir = dir;
		this.order = order;
		this.settings = settings; // addon id -> settings object from the config
		this.log = log;
		this.addons = new Map(); // id -> { id, name, description, version, status, enabled, error, hooks }
		this.hooks = { start: [], stop: [], request: [], response: [] };
		this.routes = []; // { method, path, handler, addon }
	}

	async loadAll() {
		if (!fs.existsSync(this.dir)) {
			this.log.info(`No addons folder at ${this.dir}; 0 addons loaded`);
			return;
		}
		let files = fs.readdirSync(this.dir).filter((f) => f.endsWith(".js"));
		if (this.order.length) {
			const rank = new Map(this.order.map((id, i) => [id, i]));
			files.sort((a, b) => {
				const ra = rank.get(a.replace(/\.js$/, "")) ?? Infinity;
				const rb = rank.get(b.replace(/\.js$/, "")) ?? Infinity;
				return ra === rb ? a.localeCompare(b) : ra - rb;
			});
		} else {
			files.sort();
		}
		for (const file of files) await this.loadOne(file);
		const ok = [...this.addons.values()].filter((a) => a.status === "loaded").length;
		this.log.info(`Loaded ${ok} addon(s) from ${this.dir}`);
	}

	async loadOne(file) {
		const id = file.replace(/\.js$/, "");
		const full = path.join(this.dir, file);
		const entry = { id, name: id, description: "", version: null, status: "failed", enabled: false, error: null, file: full };
		this.addons.set(id, entry);
		try {
			const source = fs.readFileSync(full, "utf8");
			const header = parseHeader(source);
			if (!header || !header.name || !header.version) {
				throw new Error('missing header: needs "name:" and "version:" in a /* ... */ comment at the top');
			}
			entry.name = header.name;
			entry.description = header.description ?? "";
			entry.version = header.version;
			const mod = await import(pathToFileURL(full).href + `?t=${Date.now()}`);
			if (typeof mod.default !== "function") throw new Error("missing default export: export default function (prism) { ... }");
			const prism = this.makePrism(entry);
			await mod.default(prism);
			entry.status = "loaded";
			entry.enabled = true;
			this.log.info(`[${id}] loaded ${header.version}`);
		} catch (err) {
			entry.status = "failed";
			entry.error = err && err.message ? err.message : String(err);
			this.log.error(`[${id}] failed to load: ${entry.error}`);
		}
	}

	makePrism(entry) {
		const self = this;
		// guard wraps hook functions so they silently no-op when the addon is disabled.
		// Route handlers are NOT guarded here; callers check entry.enabled before invoking.
		const guard = (fn) =>
			(...args) => {
				if (!entry.enabled) return undefined;
				return fn(...args);
			};
		const wrap = (list, fn) => list.push({ addon: entry.id, fn: guard(fn) });
		return {
			addon: { id: entry.id, name: entry.name, version: entry.version, path: entry.file },
			settings: makeSettings(self.settings[entry.id] ?? {}),
			// child() prefixes every log line with [addonId] for easy filtering.
			log: self.log.child(entry.id),
			server: {
				onStart: (fn) => wrap(self.hooks.start, fn),
				onStop: (fn) => wrap(self.hooks.stop, fn),
				// Return { block: true, status, message } to refuse a request.
				onRequest: (fn) => wrap(self.hooks.request, fn),
				route: (method, p, handler) => {
					const full = `/addons/${entry.id}${p}`;
					// entry is stored by reference so enabled checks reflect live state.
					self.routes.push({ method: method.toUpperCase(), path: full, handler, addon: entry.id, entry });
				},
			},
			request: {
				// Called with the outgoing request headers object. Change it in place.
				onRequest: (fn) => wrap(self.hooks.request, (ctx) => fn(ctx.headers, ctx)),
				// Called with { status, headers, body } from the site. Change headers in place.
				onResponse: (fn) => wrap(self.hooks.response, fn),
			},
		};
	}

	isEnabled(id) {
		const a = this.addons.get(id);
		return !!(a && a.enabled);
	}

	setEnabled(id, enabled) {
		const a = this.addons.get(id);
		if (!a) return { error: "not_found" };
		if (a.status === "failed") return { error: "conflict" };
		a.enabled = enabled;
		return { id, enabled };
	}

	list() {
		return [...this.addons.values()].map(({ hooks, file, ...rest }) => rest);
	}

	async runHooks(kind, ctx) {
		for (const h of this.hooks[kind]) {
			try {
				const result = await h.fn(ctx);
				if (result && result.block) return result;
			} catch (err) {
				this.log.error(`[${h.addon}] hook error: ${err && err.message ? err.message : err}`);
				return { block: true, status: 500, message: "An addon failed on this request." };
			}
		}
		return null;
	}

	async runStart(info) {
		for (const h of this.hooks.start) {
			try {
				await h.fn(info);
			} catch (err) {
				this.log.error(`[${h.addon}] onStart error: ${err && err.message ? err.message : err}`);
			}
		}
	}

	async runStop() {
		for (const h of this.hooks.stop) {
			try {
				await h.fn();
			} catch (err) {
				this.log.error(`[${h.addon}] onStop error: ${err && err.message ? err.message : err}`);
			}
		}
	}
}

// Settings object an addon sees: typed getters with fallbacks.
function makeSettings(values) {
	return {
		get: (key, fallback) => (key in values ? values[key] : fallback),
		getBoolean: (key, fallback) => {
			if (!(key in values)) return fallback;
			const v = String(values[key]).toLowerCase();
			if (["yes", "true", "on"].includes(v)) return true;
			if (["no", "false", "off"].includes(v)) return false;
			return fallback;
		},
		getNumber: (key, fallback) => {
			if (!(key in values)) return fallback;
			const n = Number(values[key]);
			return Number.isFinite(n) ? n : fallback;
		},
		has: (key) => key in values,
	};
}
