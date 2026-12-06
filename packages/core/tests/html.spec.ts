import { describe, it, expect, vi } from "vitest";

vi.mock("@rewriters/wasm", () => ({
	getRewriter: () => [{}, () => {}],
}));
import { rewriteHtml } from "../src/shared/rewriters/html";
import { encodeUrl, decodeUrl, PREFIX } from "../src/shared/url";
import type { ScramjetContext } from "../src/shared";
import type { URLMeta } from "../src/shared/rewriters/url";

function makeContext(): ScramjetContext {
	const tap = { callbacks: {} };
	return {
		prefix: new URL("https://proxy.test" + PREFIX),
		config: {
			flags: { rewriterLogs: false, sourcemaps: false, allowInvalidJs: true },
			globals: { standinfn: "$standin" },
		} as any,
		interface: {
			codecEncode: encodeUrl,
			codecDecode: decodeUrl,
			getInjectScripts: () => [],
		},
		cookieJar: {} as any,
		hooks: {
			rewriter: {
				html: {
					pre: { tap, key: "pre" },
					post: { tap, key: "post" },
				} as any,
			},
		},
	};
}

const meta: URLMeta = {
	origin: new URL("https://site.test/dir/page.html"),
	base: new URL("https://site.test/dir/page.html"),
};

const htmlCtx = {
	loadScripts: false,
	inline: false,
	source: "https://site.test/dir/page.html",
};

const expected = (u: string) =>
	`https://proxy.test${PREFIX}${encodeUrl(u)}?%24io=https%3A%2F%2Fsite.test`;

describe("rewriteHtml", () => {
	it("rewrites href, src, srcset, action, poster, meta refresh, and inline style", () => {
		const input = [
			`<meta http-equiv="refresh" content="5;url=https://site.test/next">`,
			`<a href="/about" class="nav">About</a>`,
			`<img src="pic.png" srcset="a.png 1x, https://cdn.test/b.png 2x" alt="hi">`,
			`<form action="/submit" method="post"></form>`,
			`<video poster="/poster.jpg"></video>`,
			`<div style="background:url(/bg.png)">hello</div>`,
		].join("");

		const out = rewriteHtml(input, makeContext(), meta, htmlCtx);

		expect(out).toContain(`content="5;url=${expected("https://site.test/next")}"`);
		expect(out).toContain(`href="${expected("https://site.test/dir/page.html".replace("/dir/page.html", "/about"))}"`);
		expect(out).toContain(`src="${expected("https://site.test/dir/pic.png")}"`);
		expect(out).toContain(
			`srcset="${expected("https://site.test/dir/a.png")} 1x, ${expected("https://cdn.test/b.png")} 2x"`
		);
		expect(out).toContain(`action="${expected("https://site.test/submit")}"`);
		expect(out).toContain(`poster="${expected("https://site.test/poster.jpg")}"`);
		expect(out).toContain(`style="background:url(${expected("https://site.test/bg.png")})"`);
		// Rest of markup unchanged
		expect(out).toContain(`class="nav"`);
		expect(out).toContain(`alt="hi"`);
		expect(out).toContain(`method="post"`);
		expect(out).toContain(`>hello</div>`);
	});

	it("skips contents of <template> and comments", () => {
		const input = [
			`<!-- <a href="https://comment.test/x">ignored</a> -->`,
			`<template><img src="/inside-template.png"><a href="/t">t</a><style>.x{bg:url(/t.png)}</style></template>`,
			`<p data-keep="1">plain</p>`,
		].join("");

		const out = rewriteHtml(input, makeContext(), meta, htmlCtx);

		expect(out).toContain(`<!-- <a href="https://comment.test/x">ignored</a> -->`);
		expect(out).toContain(
			`<template><img src="/inside-template.png"><a href="/t">t</a><style>.x{bg:url(/t.png)}</style></template>`
		);
		expect(out).toContain(`<p data-keep="1">plain</p>`);
	});
});
