// server/update.js — automatic update checker and optional self-updater.
// Checks GitHub Releases for a newer version at startup and every 6 hours.
// Self-updates only on git checkouts; skips Docker/Railway installs.
import { execFile as _execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const execFile = promisify(_execFile);
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

const RELEASES_URL = "https://api.github.com/repos/Jordan123456789097654/prismlab/releases/latest";
const TAG_RE = /^v?[0-9]+\.[0-9]+\.[0-9]+$/;
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FETCH_TIMEOUT_MS = 15_000;

// ── Pure helpers (all exported for unit tests) ────────────────────────────────

/** Parses "1.2.3" or "v1.2.3" into [major, minor, patch], or null if invalid. */
export function parseVersion(v) {
	if (typeof v !== "string" || !TAG_RE.test(v)) return null;
	const str = v.startsWith("v") ? v.slice(1) : v;
	return str.split(".").map(Number);
}

/** Returns true if `latest` is strictly greater than `current` (semver). */
export function isNewer(latest, current) {
	const a = parseVersion(latest);
	const b = parseVersion(current);
	if (!a || !b) return false;
	for (let i = 0; i < 3; i++) {
		if (a[i] > b[i]) return true;
		if (a[i] < b[i]) return false;
	}
	return false;
}

/** Returns true only if the tag matches the strict semver regex. */
export function isValidTag(tag) {
	return typeof tag === "string" && TAG_RE.test(tag);
}

/** Parses the GitHub releases/latest API response into { tag, published_at }, or null. */
export function parseGitHubRelease(json) {
	if (!json || typeof json !== "object") return null;
	const tag = json.tag_name;
	const published_at = json.published_at;
	if (!isValidTag(tag)) return null;
	if (typeof published_at !== "string") return null;
	return { tag, published_at };
}

/**
 * Returns true when running inside a Docker container or on Railway.
 * @param {object} env     - environment object to inspect (default process.env)
 * @param {function} fsCheck - fs.existsSync-compatible function (injected for tests)
 */
export function isContainerized(env = process.env, fsCheck = fs.existsSync) {
	if (env.RAILWAY_ENVIRONMENT !== undefined) return true;
	if (env.RAILWAY_SERVICE_ID !== undefined) return true;
	if (env.DOCKER_CONTAINER !== undefined) return true;
	try {
		if (fsCheck("/.dockerenv")) return true;
	} catch {
		/* ignore */
	}
	return false;
}

// ── Update checker ─────────────────────────────────────────────────────────────

/**
 * Creates an update checker.
 * @param {object} opts
 * @param {string}   opts.currentVersion - semver string from package.json
 * @param {object}   opts.settings       - parsed config (needs .auto_update)
 * @param {object}   opts.log            - logger with .info() and .error()
 * @param {function} opts.fetchFn        - fetch-compatible function (default globalThis.fetch)
 * @param {object}   opts.env            - environment to inspect (default process.env)
 * @param {string}   opts.root           - project root path (default: auto-detected)
 * @returns {{ start, stop, getStatus, checkOnce }}
 */
export function createUpdateChecker({
	currentVersion,
	settings,
	log,
	fetchFn = globalThis.fetch,
	env = process.env,
	root = ROOT,
} = {}) {
	let status = {
		current: currentVersion,
		latest: currentVersion,
		available: false,
		published_at: null,
	};
	let timer = null;

	async function fetchLatestRelease() {
		const controller = new AbortController();
		const timeoutHandle = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
		try {
			const res = await fetchFn(RELEASES_URL, {
				signal: controller.signal,
				headers: {
					"user-agent": "prismlab-update-checker/1 (https://github.com/Jordan123456789097654/prismlab)",
					"accept": "application/vnd.github+json",
				},
			});
			clearTimeout(timeoutHandle);
			if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
			return await res.json();
		} catch (err) {
			clearTimeout(timeoutHandle);
			throw err;
		}
	}

	async function attemptSelfUpdate(tag, publishedAt) {
		log.info(`[update] attempting self-update: ${currentVersion} → ${tag} (published ${publishedAt})`);

		// Must be a git checkout
		if (!fs.existsSync(path.join(root, ".git"))) {
			log.info("[update] not a git checkout; skipping self-update");
			return false;
		}

		// Working tree must be clean
		try {
			const { stdout } = await execFile("git", ["-C", root, "status", "--porcelain"], { timeout: 15000 });
			if (stdout.trim() !== "") {
				log.info("[update] working tree is not clean; skipping self-update");
				return false;
			}
		} catch (err) {
			log.error(`[update] git status failed: ${err.message}`);
			log.info(`[update] update attempt: ${currentVersion} → ${tag} — failed (git status error)`);
			return false;
		}

		// Record current HEAD for rollback
		let currentHead;
		try {
			const { stdout } = await execFile("git", ["-C", root, "rev-parse", "HEAD"], { timeout: 15000 });
			currentHead = stdout.trim();
		} catch (err) {
			log.error(`[update] failed to read current HEAD: ${err.message}`);
			log.info(`[update] update attempt: ${currentVersion} → ${tag} — failed (rev-parse error)`);
			return false;
		}

		// Fetch latest tags
		try {
			await execFile("git", ["-C", root, "fetch", "--tags"], { timeout: 60000 });
		} catch (err) {
			log.error(`[update] git fetch failed: ${err.message}`);
			log.info(`[update] update attempt: ${currentVersion} → ${tag} — failed (fetch error)`);
			return false;
		}

		// Checkout the release tag (detached HEAD)
		try {
			await execFile("git", ["-C", root, "checkout", "--detach", tag], { timeout: 30000 });
		} catch (err) {
			log.error(`[update] git checkout failed: ${err.message}`);
			log.info(`[update] update attempt: ${currentVersion} → ${tag} — failed (checkout error)`);
			return false;
		}

		// Run the server test suite
		const testFiles = [
			"tests/server/config.test.js",
			"tests/server/proxy.test.js",
			"tests/server/limits.test.js",
			"tests/server/addons.test.js",
			"tests/server/update.test.js",
		].map((f) => path.join(root, f));

		let testsPassed = false;
		try {
			await execFile(process.execPath, ["--test", ...testFiles], { timeout: 120000, cwd: root });
			testsPassed = true;
		} catch (err) {
			log.error(`[update] tests failed after checking out ${tag}: ${err.stderr ? err.stderr.toString().slice(0, 300) : err.message}`);
		}

		if (!testsPassed) {
			// Roll back to the previous commit
			log.info(`[update] rolling back to ${currentHead.slice(0, 12)}`);
			try {
				await execFile("git", ["-C", root, "checkout", "--detach", currentHead], { timeout: 30000 });
			} catch (rollbackErr) {
				log.error(`[update] rollback failed: ${rollbackErr.message}`);
			}
			log.info(`[update] update attempt: ${currentVersion} → ${tag} — failed (tests failed; rolled back)`);
			return false;
		}

		log.info(`[update] update attempt: ${currentVersion} → ${tag} — success`);
		log.info("[update] exiting now so the process manager can restart with the new version");
		process.exit(0);
	}

	async function checkForUpdates() {
		try {
			const json = await fetchLatestRelease();
			const release = parseGitHubRelease(json);
			if (!release) {
				log.error("[update] unexpected or missing release data from GitHub API");
				return;
			}
			const { tag, published_at } = release;
			const newer = isNewer(tag, currentVersion);
			status = { current: currentVersion, latest: tag, available: newer, published_at };

			if (newer) {
				log.info(`[update] newer version available: ${tag} (current: ${currentVersion}, published ${published_at})`);
				if (settings.auto_update) {
					if (isContainerized(env)) {
						log.info("[update] running in a container (Docker/Railway); self-update skipped — rebuild from the image to update");
					} else {
						await attemptSelfUpdate(tag, published_at);
					}
				}
			}
		} catch (err) {
			log.error(`[update] check failed: ${err.message}`);
		}
	}

	/** Runs one update check and returns a promise (used in tests and on startup). */
	async function checkOnce() {
		await checkForUpdates();
	}

	/** Starts the update checker: runs immediately, then every 6 hours. */
	function start() {
		checkForUpdates().catch((err) => log.error("[update] startup check error:", err.message));
		timer = setInterval(() => {
			checkForUpdates().catch((err) => log.error("[update] periodic check error:", err.message));
		}, CHECK_INTERVAL_MS);
		if (timer.unref) timer.unref(); // do not keep the process alive
	}

	/** Stops the periodic timer. */
	function stop() {
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
	}

	/** Returns a snapshot of the current update status. */
	function getStatus() {
		return { ...status };
	}

	return { start, stop, getStatus, checkOnce };
}
