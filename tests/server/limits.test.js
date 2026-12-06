import { test } from "node:test";
import assert from "node:assert/strict";
import { createLimiter } from "../../server/limits.js";

// ── Rate window (check) ───────────────────────────────────────────────────────

test("first request is allowed", () => {
	const limiter = createLimiter({ perMinute: 5, maxConnections: 10 });
	const result = limiter.check("1.2.3.4");
	assert.equal(result.allowed, true);
	assert.equal(result.limit, 5);
	assert.equal(result.remaining, 4);
});

test("remaining decrements with each call", () => {
	const limiter = createLimiter({ perMinute: 5, maxConnections: 10 });
	const r1 = limiter.check("1.2.3.4");
	const r2 = limiter.check("1.2.3.4");
	const r3 = limiter.check("1.2.3.4");
	assert.equal(r1.remaining, 4);
	assert.equal(r2.remaining, 3);
	assert.equal(r3.remaining, 2);
});

test("request at perMinute limit is still allowed (the last one)", () => {
	const limiter = createLimiter({ perMinute: 3, maxConnections: 10 });
	let result;
	for (let i = 0; i < 3; i++) result = limiter.check("1.2.3.4");
	assert.equal(result.allowed, true);
	assert.equal(result.remaining, 0);
});

test("request beyond perMinute is not allowed", () => {
	const limiter = createLimiter({ perMinute: 3, maxConnections: 10 });
	for (let i = 0; i < 3; i++) limiter.check("1.2.3.4");
	const result = limiter.check("1.2.3.4");
	assert.equal(result.allowed, false);
});

test("different IPs have independent rate windows", () => {
	const limiter = createLimiter({ perMinute: 1, maxConnections: 10 });
	const r1 = limiter.check("1.1.1.1");
	const r2 = limiter.check("2.2.2.2");
	assert.equal(r1.allowed, true);
	assert.equal(r2.allowed, true);
});

test("check returns resetSeconds > 0", () => {
	const limiter = createLimiter({ perMinute: 5, maxConnections: 10 });
	const { resetSeconds } = limiter.check("1.2.3.4");
	assert.ok(resetSeconds > 0 && resetSeconds <= 60);
});

// ── Connection cap (acquire / release) ────────────────────────────────────────

test("acquire returns true when under maxConnections", () => {
	const limiter = createLimiter({ perMinute: 1000, maxConnections: 3 });
	assert.equal(limiter.acquire("1.2.3.4"), true);
	assert.equal(limiter.acquire("1.2.3.4"), true);
	assert.equal(limiter.acquire("1.2.3.4"), true);
});

test("acquire returns false when at maxConnections", () => {
	const limiter = createLimiter({ perMinute: 1000, maxConnections: 2 });
	limiter.acquire("1.2.3.4");
	limiter.acquire("1.2.3.4");
	assert.equal(limiter.acquire("1.2.3.4"), false);
});

test("release allows a new acquire", () => {
	const limiter = createLimiter({ perMinute: 1000, maxConnections: 1 });
	assert.equal(limiter.acquire("1.2.3.4"), true);
	assert.equal(limiter.acquire("1.2.3.4"), false);
	limiter.release("1.2.3.4");
	assert.equal(limiter.acquire("1.2.3.4"), true);
});

test("release on unknown IP does not throw", () => {
	const limiter = createLimiter({ perMinute: 1000, maxConnections: 10 });
	assert.doesNotThrow(() => limiter.release("9.9.9.9"));
});

test("connection caps are per-IP", () => {
	const limiter = createLimiter({ perMinute: 1000, maxConnections: 1 });
	limiter.acquire("1.1.1.1");
	// Second IP should not be blocked by first IP's cap
	assert.equal(limiter.acquire("2.2.2.2"), true);
	assert.equal(limiter.acquire("1.1.1.1"), false);
});
