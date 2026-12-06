import { describe, it, expect } from "vitest";
import {
	PREFIX,
	encodeUrl,
	decodeUrl,
	isPrefixed,
	stripPrefix,
	toPrefixedPath,
	fromPrefixedPath,
	UnknownCodecVersionError,
} from "../src/shared/url";

const urls = [
	"https://example.com/",
	"http://example.com:8080/a/b?c=d&e=f#frag",
	"https://example.com/path?q=a%20b&r=%E2%9C%93",
	"https://münchen.example/ü/????q=ñ#é",
	"https://[2001:db8::1]:3000/x?y=1",
	"http://[::1]/",
	"https://user:pw@host.test/p;params?x=y",
	"https://a.test/?a=1&a=2#",
	"https://a.test/" + "x".repeat(5000),
	"",
	"a",
	"ab",
	"abc",
	"data:text/plain;base64,SGVsbG8=",
	"https://emoji.test/?????=??",
];

describe("url codec", () => {
	it("uses the pl prefix", () => expect(PREFIX).toBe("/~/pl/"));
	it.each(urls)("round-trips %s", (u) => {
		const e = encodeUrl(u);
		expect(e[0]).toBe("1");
		expect(e).toMatch(/^[A-Za-z0-9_-]+$/);
		expect(decodeUrl(e)).toBe(u);
		expect(fromPrefixedPath(toPrefixedPath(u))).toBe(u);
	});
	it("is not plain encodeURIComponent", () => {
		expect(encodeUrl("https://a.test/")).not.toBe(
			encodeURIComponent("https://a.test/")
		);
	});
	it("rejects unknown versions", () => {
		expect(() => decodeUrl("2abc")).toThrow(UnknownCodecVersionError);
		expect(() => decodeUrl("2abc")).toThrow(/unknown PrismLab URL codec version "2"/);
		expect(() => decodeUrl("")).toThrow(UnknownCodecVersionError);
		expect(() => decodeUrl("https%3A%2F%2Fa")).toThrow(UnknownCodecVersionError);
	});
	it("rejects malformed payloads", () => {
		expect(() => decodeUrl("1a")).toThrow();
		expect(() => decodeUrl("1ab!")).toThrow();
	});
	it("detects the prefix", () => {
		const p = toPrefixedPath("https://a.test/");
		expect(isPrefixed(p)).toBe(true);
		expect(isPrefixed("https://proxy.test" + p + "?x=1#h")).toBe(true);
		expect(isPrefixed("/other/" + encodeUrl("x"))).toBe(false);
		expect(isPrefixed("/~/sj/abc")).toBe(false);
		expect(isPrefixed("https://proxy.test/x" + p)).toBe(false);
		expect(stripPrefix(p + "?q=1#h")).toBe(encodeUrl("https://a.test/"));
		expect(stripPrefix("/nope")).toBeNull();
		expect(() => fromPrefixedPath("/nope")).toThrow();
	});
});
