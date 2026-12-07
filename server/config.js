// Reads prismlab.config.txt: "key = value" lines, "# comments", and [addon] sections.
// Every value is checked against the schema below. Errors name the line that is wrong.
import fs from "node:fs";

const SCHEMA = {
	host: { type: "text", default: "0.0.0.0" },
	port: { type: "number", default: 8080, min: 1, max: 65535 },
	public_url: { type: "text", default: "" },
	rate_limit_per_minute: { type: "number", default: 300, min: 1 },
	max_connections_per_ip: { type: "number", default: 20, min: 1 },
	max_response_mb: { type: "number", default: 64, min: 1 },
	timeout_seconds: { type: "number", default: 60, min: 1 },
	blocklist: { type: "text", default: "blocklist.txt" },
	block_private_addresses: { type: "yesno", default: false },
	log_level: { type: "choice", default: "full", choices: ["full", "basic", "none"] },
	demo_enabled: { type: "yesno", default: true },
	demo_default_search: { type: "choice", default: "duckduckgo", choices: ["duckduckgo", "google", "bing"] },
	demo_theme: { type: "choice", default: "dark", choices: ["dark", "light", "system"] },
	api_enabled: { type: "yesno", default: true },
	addons_dir: { type: "text", default: "addons" },
	addon_order: { type: "text", default: "" },
	auto_update: { type: "yesno", default: true },
};

const YES = new Set(["yes", "true", "on"]);
const NO = new Set(["no", "false", "off"]);

export class ConfigError extends Error {}

function parseValue(key, raw, where) {
	const spec = SCHEMA[key];
	if (!spec) throw new ConfigError(`${where}: unknown setting "${key}"`);
	const v = raw.trim();
	switch (spec.type) {
		case "number": {
			if (!/^-?\d+$/.test(v)) throw new ConfigError(`${where}: ${key} must be a whole number, got "${v}"`);
			const n = Number(v);
			if (spec.min !== undefined && n < spec.min) throw new ConfigError(`${where}: ${key} must be at least ${spec.min}`);
			if (spec.max !== undefined && n > spec.max) throw new ConfigError(`${where}: ${key} must be at most ${spec.max}`);
			return n;
		}
		case "yesno": {
			const low = v.toLowerCase();
			if (YES.has(low)) return true;
			if (NO.has(low)) return false;
			throw new ConfigError(`${where}: ${key} must be yes or no, got "${v}"`);
		}
		case "choice": {
			if (!spec.choices.includes(v)) throw new ConfigError(`${where}: ${key} must be one of ${spec.choices.join(", ")}, got "${v}"`);
			return v;
		}
		default:
			return v;
	}
}

// Replaces ${NAME} with the environment variable NAME. Missing variables become "".
function expandEnv(value) {
	return value.replace(/\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g, (_, name) => process.env[name] ?? "");
}

export function parseConfigText(text, file = "prismlab.config.txt") {
	const settings = {};
	const addons = {};
	let section = null;
	const lines = text.split(/\r?\n/);
	lines.forEach((line, i) => {
		const where = `${file} line ${i + 1}`;
		const trimmed = line.trim();
		if (trimmed === "" || trimmed.startsWith("#")) return;
		const sec = trimmed.match(/^\[([A-Za-z0-9._-]+)\]$/);
		if (sec) {
			section = sec[1];
			addons[section] ??= {};
			return;
		}
		const eq = trimmed.indexOf("=");
		if (eq === -1) throw new ConfigError(`${where}: expected "key = value"`);
		const key = trimmed.slice(0, eq).trim();
		const raw = trimmed.slice(eq + 1);
		if (section) {
			addons[section][key] = expandEnv(raw.trim());
			return;
		}
		settings[key] = parseValue(key, raw, where);
	});

	const resolved = {};
	for (const [key, spec] of Object.entries(SCHEMA)) {
		const env = process.env[`PRISM_${key.toUpperCase()}`];
		if (env !== undefined && env !== "") resolved[key] = parseValue(key, env, `environment PRISM_${key.toUpperCase()}`);
		else if (key in settings) resolved[key] = settings[key];
		else resolved[key] = spec.default;
	}
	// Railway and similar hosts set PORT. It wins over the config file, but not over PRISM_PORT.
	if (process.env.PORT && !process.env.PRISM_PORT && !("port" in settings)) {
		resolved.port = parseValue("port", process.env.PORT, "environment PORT");
	}
	return { settings: resolved, addons };
}

export function loadConfig(file = "prismlab.config.txt") {
	if (!fs.existsSync(file)) {
		// No file is fine: every setting has a default.
		return parseConfigText("", file);
	}
	return parseConfigText(fs.readFileSync(file, "utf8"), file);
}

// Keys that must never be shown through the API.
const SECRET_HINT = /key|secret|password|token/i;

export function publicConfig(settings) {
	const out = {};
	for (const [k, v] of Object.entries(settings)) out[k] = SECRET_HINT.test(k) ? "***" : v;
	return out;
}

export { SCHEMA };
