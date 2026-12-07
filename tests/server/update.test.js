import { test } from "node:test";
import assert from "node:assert/strict";
import {
	parseVersion,
	isNewer,
	isValidTag,
	parseGitHubRelease,
	isContainerized,
	createUpdateChecker,
} from "../../server/update.js";

// ── parseVersion ──────────────────────────────────────────────────────────────

test("parseVersion parses valid semver without prefix", () => {
	assert.deepEqual(parseVersion("1.2.3"), [1, 2, 3]);
	assert.deepEqual(parseVersion("0.0.0"), [0, 0, 0]);
	assert.deepEqual(parseVersion("10.20.30"), [10, 20, 30]);
});

test("parseVersion parses valid semver with v prefix", () => {
	assert.deepEqual(parseVersion("v1.2.3"), [1, 2, 3]);
	assert.deepEqual(parseVersion("v0.0.1"), [0, 0, 1]);
});

test("parseVersion returns null for invalid versions", () => {
	assert.equal(parseVersion("abc"), null);
	assert.equal(parseVersion("1.2"), null);
	assert.equal(parseVersion("1.2.3.4"), null);
	assert.equal(parseVersion(""), null);
	assert.equal(parseVersion("v1.2"), null);
	assert.equal(parseVersion(null), null);
	assert.equal(parseVersion(42), null);
	assert.equal(parseVersion("v1.0.0-beta"), null);
});

// ── isNewer ───────────────────────────────────────────────────────────────────

test("isNewer returns true when major is greater", () => {
	assert.equal(isNewer("2.0.0", "1.9.9"), true);
});

test("isNewer returns true when minor is greater", () => {
	assert.equal(isNewer("1.1.0", "1.0.0"), true);
});

test("isNewer returns true when patch is greater", () => {
	assert.equal(isNewer("1.0.1", "1.0.0"), true);
});

test("isNewer handles v-prefixed tags on either side", () => {
	assert.equal(isNewer("v1.1.0", "1.0.0"), true);
	assert.equal(isNewer("1.1.0", "v1.0.0"), true);
	assert.equal(isNewer("v1.1.0", "v1.0.0"), true);
});

test("isNewer returns false for equal versions", () => {
	assert.equal(isNewer("1.0.0", "1.0.0"), false);
	assert.equal(isNewer("v1.0.0", "v1.0.0"), false);
});

test("isNewer returns false when latest is older", () => {
	assert.equal(isNewer("0.9.0", "1.0.0"), false);
	assert.equal(isNewer("1.0.0", "1.0.1"), false);
	assert.equal(isNewer("1.9.9", "2.0.0"), false);
});

test("isNewer returns false for invalid versions", () => {
	assert.equal(isNewer("bad", "1.0.0"), false);
	assert.equal(isNewer("1.0.0", "bad"), false);
	assert.equal(isNewer(null, "1.0.0"), false);
});

// ── isValidTag ────────────────────────────────────────────────────────────────

test("isValidTag accepts valid semver tags", () => {
	assert.equal(isValidTag("v1.0.0"), true);
	assert.equal(isValidTag("1.0.0"), true);
	assert.equal(isValidTag("10.20.30"), true);
	assert.equal(isValidTag("v0.0.0"), true);
});

test("isValidTag rejects bad input", () => {
	assert.equal(isValidTag(""), false);
	assert.equal(isValidTag("v1.0"), false);
	assert.equal(isValidTag("1.0.0.0"), false);
	assert.equal(isValidTag("v1.0.0-beta"), false);
	assert.equal(isValidTag("v1.0.0-rc1"), false);
	assert.equal(isValidTag("../evil"), false);
	assert.equal(isValidTag(null), false);
	assert.equal(isValidTag(undefined), false);
	assert.equal(isValidTag(42), false);
	assert.equal(isValidTag("; rm -rf /"), false);
	assert.equal(isValidTag("v1.0.0; rm -rf /"), false);
	assert.equal(isValidTag("HEAD"), false);
	assert.equal(isValidTag("main"), false);
});

// ── parseGitHubRelease ────────────────────────────────────────────────────────

test("parseGitHubRelease parses a valid response with v prefix", () => {
	const json = { tag_name: "v1.1.0", published_at: "2024-01-01T00:00:00Z" };
	assert.deepEqual(parseGitHubRelease(json), { tag: "v1.1.0", published_at: "2024-01-01T00:00:00Z" });
});

test("parseGitHubRelease parses a tag without v prefix", () => {
	const json = { tag_name: "1.2.3", published_at: "2024-06-15T12:00:00Z" };
	assert.deepEqual(parseGitHubRelease(json), { tag: "1.2.3", published_at: "2024-06-15T12:00:00Z" });
});

test("parseGitHubRelease returns null for invalid tag", () => {
	assert.equal(parseGitHubRelease({ tag_name: "not-a-semver", published_at: "2024-01-01T00:00:00Z" }), null);
	assert.equal(parseGitHubRelease({ tag_name: "", published_at: "2024-01-01T00:00:00Z" }), null);
	assert.equal(parseGitHubRelease({ tag_name: "v1.0.0-rc1", published_at: "2024-01-01T00:00:00Z" }), null);
});

test("parseGitHubRelease returns null for missing or non-string published_at", () => {
	assert.equal(parseGitHubRelease({ tag_name: "v1.0.0" }), null);
	assert.equal(parseGitHubRelease({ tag_name: "v1.0.0", published_at: 12345 }), null);
	assert.equal(parseGitHubRelease({ tag_name: "v1.0.0", published_at: null }), null);
});

test("parseGitHubRelease returns null for null, undefined, or non-object", () => {
	assert.equal(parseGitHubRelease(null), null);
	assert.equal(parseGitHubRelease(undefined), null);
	assert.equal(parseGitHubRelease("string"), null);
	assert.equal(parseGitHubRelease(42), null);
});

// ── isContainerized ───────────────────────────────────────────────────────────

test("isContainerized returns false for empty env without dockerenv file", () => {
	assert.equal(isContainerized({}, () => false), false);
});

test("isContainerized detects RAILWAY_ENVIRONMENT", () => {
	assert.equal(isContainerized({ RAILWAY_ENVIRONMENT: "production" }, () => false), true);
});

test("isContainerized detects RAILWAY_SERVICE_ID", () => {
	assert.equal(isContainerized({ RAILWAY_SERVICE_ID: "abc123" }, () => false), true);
});

test("isContainerized detects DOCKER_CONTAINER", () => {
	assert.equal(isContainerized({ DOCKER_CONTAINER: "1" }, () => false), true);
});

test("isContainerized detects /.dockerenv file via injected fsCheck", () => {
	assert.equal(isContainerized({}, () => true), true);
});

test("isContainerized ignores unrelated env vars", () => {
	assert.equal(isContainerized({ PORT: "3000", NODE_ENV: "production", HOME: "/root" }, () => false), false);
});

// ── createUpdateChecker ───────────────────────────────────────────────────────

function makeLog() {
	const messages = [];
	const log = {
		info: (...args) => messages.push(args.join(" ")),
		error: (...args) => messages.push(args.join(" ")),
	};
	return { log, messages };
}

function stubFetch(tag, published_at) {
	return async () => ({
		ok: true,
		json: async () => ({ tag_name: tag, published_at }),
	});
}

test("getStatus returns initial state before any check", () => {
	const { log } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: async () => { throw new Error("should not be called"); },
		env: {},
	});
	const s = checker.getStatus();
	assert.equal(s.current, "1.0.0");
	assert.equal(s.latest, "1.0.0");
	assert.equal(s.available, false);
	assert.equal(s.published_at, null);
});

test("checkOnce sets available=true when newer version is found", async () => {
	const { log } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: stubFetch("v2.0.0", "2024-01-01T00:00:00Z"),
		env: {},
	});
	await checker.checkOnce();
	const s = checker.getStatus();
	assert.equal(s.available, true);
	assert.equal(s.latest, "v2.0.0");
	assert.equal(s.current, "1.0.0");
	assert.equal(s.published_at, "2024-01-01T00:00:00Z");
});

test("checkOnce sets available=false when already on latest", async () => {
	const { log } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "2.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: stubFetch("v2.0.0", "2024-01-01T00:00:00Z"),
		env: {},
	});
	await checker.checkOnce();
	const s = checker.getStatus();
	assert.equal(s.available, false);
	assert.equal(s.latest, "v2.0.0");
});

test("checkOnce logs a notice when a newer version is found", async () => {
	const { log, messages } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: stubFetch("v2.0.0", "2024-01-01T00:00:00Z"),
		env: {},
	});
	await checker.checkOnce();
	assert.ok(messages.some((m) => /v2\.0\.0/.test(m)), "expected log message mentioning v2.0.0");
});

test("checkOnce skips self-update on Railway (injected env)", async () => {
	const { log, messages } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: true },
		log,
		fetchFn: stubFetch("v2.0.0", "2024-01-01T00:00:00Z"),
		env: { RAILWAY_ENVIRONMENT: "production" },
	});
	await checker.checkOnce();
	assert.ok(
		messages.some((m) => /container|Docker|Railway/i.test(m)),
		"expected a container-detection log message",
	);
});

test("checkOnce skips self-update on Docker (injected env)", async () => {
	const { log, messages } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: true },
		log,
		fetchFn: stubFetch("v2.0.0", "2024-01-01T00:00:00Z"),
		env: { DOCKER_CONTAINER: "1" },
	});
	await checker.checkOnce();
	assert.ok(
		messages.some((m) => /container|Docker|Railway/i.test(m)),
		"expected a container-detection log message",
	);
});

test("checkOnce handles fetch network failure gracefully", async () => {
	const { log, messages } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: async () => { throw new Error("ECONNREFUSED"); },
		env: {},
	});
	await checker.checkOnce(); // must not throw
	assert.ok(messages.some((m) => /check failed/i.test(m)), "expected check-failed log on network error");
});

test("checkOnce handles non-ok HTTP response from GitHub gracefully", async () => {
	const { log, messages } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: async () => ({ ok: false, status: 404 }),
		env: {},
	});
	await checker.checkOnce(); // must not throw
	assert.ok(messages.some((m) => /check failed|404/i.test(m)), "expected error log for 404");
});

test("checkOnce handles malformed GitHub JSON gracefully", async () => {
	const { log, messages } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: async () => ({ ok: true, json: async () => ({ message: "Not Found" }) }),
		env: {},
	});
	await checker.checkOnce(); // must not throw
	assert.ok(messages.some((m) => /unexpected|missing/i.test(m)), "expected error log for bad JSON shape");
});

test("stop does not throw when called before start", () => {
	const { log } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: stubFetch("v1.0.0", "2024-01-01T00:00:00Z"),
		env: {},
	});
	assert.doesNotThrow(() => checker.stop());
});

test("getStatus returns a copy, not the internal reference", async () => {
	const { log } = makeLog();
	const checker = createUpdateChecker({
		currentVersion: "1.0.0",
		settings: { auto_update: false },
		log,
		fetchFn: stubFetch("v2.0.0", "2024-01-01T00:00:00Z"),
		env: {},
	});
	await checker.checkOnce();
	const s1 = checker.getStatus();
	s1.available = "mutated";
	const s2 = checker.getStatus();
	assert.equal(s2.available, true); // internal state unchanged
});
