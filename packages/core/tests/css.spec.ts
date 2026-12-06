import { describe, it, expect, vi } from "vitest";

vi.mock("@rewriters/wasm", () => ({
	getRewriter: () => [{}, () => {}],
}));
import { mapCssUrls } from "../src/shared/rewriters/css-tokens";
import { rewriteCss, unrewriteCss, cssMayHoldUrl } from "../src/shared/rewriters/css";
import { encodeUrl, decodeUrl, PREFIX } from "../src/shared/url";
import type { ScramjetContext } from "../src/shared";
import type { URLMeta } from "../src/shared/rewriters/url";

function makeContext(): ScramjetContext {
	return {
		prefix: new URL("https://proxy.test" + PREFIX),
		config: {
			flags: { rewriterLogs: false },
		} as any,
		interface: {
			codecEncode: encodeUrl,
			codecDecode: decodeUrl,
			getInjectScripts: () => [],
		},
		cookieJar: {} as any,
	};
}

const meta: URLMeta = {
	origin: new URL("https://site.test/dir/page.html"),
	base: new URL("https://site.test/dir/page.html"),
};

describe("css-tokens mapCssUrls", () => {
	it("rewrites quoted and unquoted url()", () => {
		const input = `a { background: url(a.png); } b { background: url("b.png"); } c { background: url('c.png'); }`;
		const out = mapCssUrls(input, (u, kind) => `${kind}:${u}`);
		expect(out).toBe(
			`a { background: url(url:a.png); } b { background: url("url:b.png"); } c { background: url('url:c.png'); }`
		);
	});

	it("handles @import with string and url()", () => {
		const input = `@import "a.css"; @import 'b.css' screen; @import url(c.css); @import url("d.css");`;
		const seen: Array<[string, string]> = [];
		const out = mapCssUrls(input, (u, kind) => {
			seen.push([kind, u]);
			return `X/${u}`;
		});
		expect(seen).toEqual([
			["import", "a.css"],
			["import", "b.css"],
			["import", "c.css"],
			["import", "d.css"],
		]);
		expect(out).toBe(
			`@import "X/a.css"; @import 'X/b.css' screen; @import url(X/c.css); @import url("X/d.css");`
		);
	});

	it("handles escaped characters in url() and @import", () => {
		const input = `a { bg: url(foo\\20 bar.png); } b { bg: url("q\\22 uote.png"); } c { bg: \\75rl(esc.png); }`;
		const seen: string[] = [];
		const out = mapCssUrls(input, (u) => {
			seen.push(u);
			return `https://cdn.test/${u}`;
		});
		expect(seen).toEqual(["foo bar.png", 'q"uote.png', "esc.png"]);
		expect(out).toContain(`url("https://cdn.test/foo bar.png")`);
		expect(out).toContain(`url("https://cdn.test/q\\"uote.png")`);
		expect(out).toContain(`\\75rl(https://cdn.test/esc.png)`);
	});

	it("ignores url() and @import inside comments and non-import strings", () => {
		const input = `/* url(comment.png) @import "nope.css"; */ a { content: "url(str.png)"; background: url(real.png); }`;
		const seen: string[] = [];
		const out = mapCssUrls(input, (u) => {
			seen.push(u);
			return "REWRITTEN";
		});
		expect(seen).toEqual(["real.png"]);
		expect(out).toBe(
			`/* url(comment.png) @import "nope.css"; */ a { content: "url(str.png)"; background: url(REWRITTEN); }`
		);
	});

	it("handles image-set() strings and url()", () => {
		const input = `a { background-image: image-set("1x.png" 1x, url(2x.png) 2x); }`;
		const out = mapCssUrls(input, (u, kind) => `${kind}:${u}`);
		expect(out).toBe(
			`a { background-image: image-set("image-set:1x.png" 1x, url(url:2x.png) 2x); }`
		);
	});
});

describe("rewriteCss / unrewriteCss", () => {
	it("detects uppercase @IMPORT in cssMayHoldUrl", () => {
		expect(cssMayHoldUrl(`@IMPORT "a.css";`)).toBe(true);
		expect(cssMayHoldUrl(`a { color: red; }`)).toBe(false);
	});

	it("round-trips rewritten CSS and preserves local #fragment urls", () => {
		const ctx = makeContext();
		const css = `@import "theme.css"; .a { mask: url(#clip); bg: url(/img/a.png); }`;
		const rewritten = rewriteCss(css, ctx, meta);
		expect(rewritten).toContain("url(#clip)");
		expect(rewritten).toContain(PREFIX);
		expect(unrewriteCss(rewritten, ctx)).toBe(
			`@import "https://site.test/dir/theme.css"; .a { mask: url(#clip); bg: url(https://site.test/img/a.png); }`
		);
	});
});
