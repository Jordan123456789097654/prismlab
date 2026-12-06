import { test } from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { loadBlocklist, isBlocked, isPrivateAddress, parseTarget, ProxyError } from "../../server/proxy.js";

// ── loadBlocklist ─────────────────────────────────────────────────────────────

test("loadBlocklist returns empty set for nonexistent file", () => {
	const result = loadBlocklist("/does/not/exist/blocklist.txt");
	assert.equal(result.size, 0);
});

test("loadBlocklist loads domains from file", () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prism-proxy-test-"));
	const file = path.join(dir, "blocklist.txt");
	fs.writeFileSync(file, "example.com\nbadsite.org\n");
	const result = loadBlocklist(file);
	assert.ok(result.has("example.com"));
	assert.ok(result.has("badsite.org"));
	assert.equal(result.size, 2);
	fs.rmSync(dir, { recursive: true, force: true });
});

test("loadBlocklist skips comments and blank lines", () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prism-proxy-test-"));
	const file = path.join(dir, "blocklist.txt");
	fs.writeFileSync(file, "# comment\n\nexample.com\n  # another comment\n");
	const result = loadBlocklist(file);
	assert.equal(result.size, 1);
	assert.ok(result.has("example.com"));
	fs.rmSync(dir, { recursive: true, force: true });
});

test("loadBlocklist strips http(s):// prefix", () => {
	const dir = fs.mkdtempSync(path.join(os.tmpdir(), "prism-proxy-test-"));
	const file = path.join(dir, "blocklist.txt");
	fs.writeFileSync(file, "https://example.com\nhttp://other.org/path\n");
	const result = loadBlocklist(file);
	assert.ok(result.has("example.com"));
	assert.ok(result.has("other.org"));
	fs.rmSync(dir, { recursive: true, force: true });
});

// ── isBlocked ─────────────────────────────────────────────────────────────────

test("isBlocked: exact hostname match", () => {
	const bl = new Set(["example.com"]);
	assert.equal(isBlocked("example.com", bl), true);
});

test("isBlocked: subdomain of blocked domain", () => {
	const bl = new Set(["example.com"]);
	assert.equal(isBlocked("sub.example.com", bl), true);
	assert.equal(isBlocked("deep.sub.example.com", bl), true);
});

test("isBlocked: unrelated domain is not blocked", () => {
	const bl = new Set(["example.com"]);
	assert.equal(isBlocked("notexample.com", bl), false);
	assert.equal(isBlocked("other.org", bl), false);
});

test("isBlocked: empty blocklist blocks nothing", () => {
	assert.equal(isBlocked("example.com", new Set()), false);
});

// ── isPrivateAddress ──────────────────────────────────────────────────────────

test("isPrivateAddress: 127.0.0.1 is private (loopback)", () => {
	assert.equal(isPrivateAddress("127.0.0.1"), true);
});

test("isPrivateAddress: 10.1.2.3 is private (10.0.0.0/8)", () => {
	assert.equal(isPrivateAddress("10.1.2.3"), true);
});

test("isPrivateAddress: 192.168.0.1 is private (192.168.0.0/16)", () => {
	assert.equal(isPrivateAddress("192.168.0.1"), true);
});

test("isPrivateAddress: 169.254.169.254 is private (link-local / metadata)", () => {
	assert.equal(isPrivateAddress("169.254.169.254"), true);
});

test("isPrivateAddress: 8.8.8.8 is not private", () => {
	assert.equal(isPrivateAddress("8.8.8.8"), false);
});

test("isPrivateAddress: ::1 is private (IPv6 loopback)", () => {
	assert.equal(isPrivateAddress("::1"), true);
});

// ── parseTarget ───────────────────────────────────────────────────────────────

test("parseTarget: missing URL throws ProxyError 400 missing_url", () => {
	try {
		parseTarget(null);
		assert.fail("should have thrown");
	} catch (err) {
		assert.ok(err instanceof ProxyError);
		assert.equal(err.status, 400);
		assert.equal(err.code, "missing_url");
	}
});

test("parseTarget: invalid URL throws ProxyError 400 invalid_url", () => {
	try {
		parseTarget("not a url");
		assert.fail("should have thrown");
	} catch (err) {
		assert.ok(err instanceof ProxyError);
		assert.equal(err.status, 400);
		assert.equal(err.code, "invalid_url");
	}
});

test("parseTarget: non-http protocol throws ProxyError 400 unsupported_protocol", () => {
	try {
		parseTarget("ftp://example.com/file");
		assert.fail("should have thrown");
	} catch (err) {
		assert.ok(err instanceof ProxyError);
		assert.equal(err.status, 400);
		assert.equal(err.code, "unsupported_protocol");
	}
});

test("parseTarget: valid http URL returns URL object", () => {
	const url = parseTarget("http://example.com/path?q=1");
	assert.ok(url instanceof URL);
	assert.equal(url.hostname, "example.com");
});

test("parseTarget: valid https URL returns URL object", () => {
	const url = parseTarget("https://example.com/");
	assert.ok(url instanceof URL);
	assert.equal(url.protocol, "https:");
});
