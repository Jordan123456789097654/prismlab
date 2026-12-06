import test from "node:test";
import assert from "node:assert/strict";
import { resolveInput, searchUrl, displayUrl, INTERNAL_NEWTAB } from "../src/logic/address.ts";
import { HistoryStack } from "../src/logic/history.ts";
import { mapError, parseErrorBody, ERROR_CODES } from "../src/logic/errors.ts";

test("plain words go to the default search engine", () => {
	const r = resolveInput("hello world");
	assert.equal(r.kind, "search");
	assert.equal(r.kind === "search" && r.url, "https://duckduckgo.com/?q=hello%20world");
});
test("engines", () => {
	assert.match(searchUrl("a b", "google"), /^https:\/\/www\.google\.com\/search\?q=a%20b$/);
	assert.match(searchUrl("a", "bing"), /^https:\/\/www\.bing\.com\/search\?q=a$/);
	assert.match(searchUrl("a", "nope" as never), /duckduckgo/);
});
test("a single word is a search, not a host", () => {
	assert.equal(resolveInput("cats").kind, "search");
});
test("http/https URLs load directly", () => {
	assert.deepEqual(resolveInput("https://example.com/a?b=1"), { kind: "url", url: "https://example.com/a?b=1" });
	assert.deepEqual(resolveInput("HTTP://example.com"), { kind: "url", url: "http://example.com/" });
});
test("bare domains get https", () => {
	assert.deepEqual(resolveInput("example.com/x"), { kind: "url", url: "https://example.com/x" });
	assert.equal(resolveInput("localhost:3000").kind, "url");
});
test("other schemes and spaced input are searches", () => {
	assert.equal(resolveInput("javascript:alert(1)").kind, "search");
	assert.equal(resolveInput("file:///etc/passwd").kind, "search");
	assert.equal(resolveInput("example.com is nice").kind, "search");
});
test("empty", () => {
	assert.deepEqual(resolveInput("   "), { kind: "empty" });
});
test("displayUrl hides internal pages", () => {
	assert.equal(displayUrl(INTERNAL_NEWTAB), "");
	assert.equal(displayUrl("https://a.b/"), "https://a.b/");
});

test("history: push/back/forward", () => {
	const h = new HistoryStack();
	assert.equal(h.current, null);
	assert.equal(h.back(), null);
	h.push("a");
	h.push("b");
	h.push("c");
	assert.equal(h.back(), "b");
	assert.equal(h.back(), "a");
	assert.equal(h.back(), null);
	assert.equal(h.forward(), "b");
	assert.equal(h.canForward, true);
});
test("history: push drops forward entries and ignores duplicates", () => {
	const h = new HistoryStack();
	h.push("a");
	h.push("b");
	h.back();
	assert.equal(h.push("c"), true);
	assert.equal(h.canForward, false);
	assert.equal(h.push("c"), false);
	assert.equal(h.length, 2);
});
test("history: stacks are independent per tab", () => {
	const t1 = new HistoryStack();
	const t2 = new HistoryStack();
	t1.push("a");
	t1.push("b");
	t2.push("x");
	assert.equal(t2.canBack, false);
	assert.equal(t1.canBack, true);
});
test("history: replace", () => {
	const h = new HistoryStack();
	h.replace("a");
	h.push("b");
	h.replace("b2");
	assert.equal(h.current, "b2");
	assert.equal(h.back(), "a");
});

test("every API error code has its own message and retry", () => {
	const seen = new Set<string>();
	for (const code of ["blocked", "private_address", "upstream_unreachable", "upstream_timeout", "payload_too_large", "too_many_redirects", "rate_limited"]) {
		assert.ok(ERROR_CODES.includes(code), code);
		const e = mapError(code);
		assert.equal(e.canRetry, true);
		assert.notEqual(e.title, mapError("zzz").title);
		seen.add(e.message);
	}
	assert.equal(seen.size, 7);
});
test("unknown code falls back", () => {
	assert.equal(mapError("weird").code, "weird");
	assert.equal(mapError(null).title, "Something went wrong");
	assert.equal(mapError("constructor").title, "Something went wrong");
});
test("parseErrorBody", () => {
	assert.equal(parseErrorBody('{"error":{"code":"blocked","message":"x"}}'), "blocked");
	assert.equal(parseErrorBody("<html>"), null);
	assert.equal(parseErrorBody('{"ok":true}'), null);
});
