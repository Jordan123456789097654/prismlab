import {
	URLMeta,
	isFragmentOnly,
	rewriteUrl,
	unrewriteUrl,
} from "@rewriters/url";
import { ScramjetContext } from "@/shared";
import { RegExp_exec, String } from "@/shared/snapshot";
import { mapCssUrls } from "./css-tokens";

export function rewriteCss(
	css: string,
	context: ScramjetContext,
	meta: URLMeta
) {
	return handleCss("rewrite", css, context, meta);
}

export function unrewriteCss(css: string, context: ScramjetContext) {
	return handleCss("unrewrite", css, context);
}

/**
 * Whether `css` has anything {@link handleCss} would change: a `url(` or an
 * `@import`, as its two expressions spell them. Most of what goes through here
 * - an animation's `transform`, a `--var` - has neither, and both expressions
 * cost far more than this to run over it.
 */
const mayHoldUrl = /url\(|image-set\(|@import|\\/i;

export function cssMayHoldUrl(css: string): boolean {
	return RegExp_exec(mayHoldUrl, css) !== null;
}

function handleCss(
	type: "rewrite" | "unrewrite",
	css: string,
	context: ScramjetContext,
	meta?: URLMeta
) {
	css = String(css);
	if (!cssMayHoldUrl(css)) return css;

	// https://drafts.csswg.org/css-values-4/#local-urls - a URL whose first
	// character is `#` is a reference to an element in the document that uses
	// the style (an SVG gradient, clip path, mask, filter or marker). It is
	// never resolved against a base, so a rewritten one is an external
	// resource that never renders
	return mapCssUrls(css, (url) => {
		if (isFragmentOnly(url)) return url;

		return type === "rewrite"
			? rewriteUrl(url.trim(), context, meta!)
			: unrewriteUrl(url.trim(), context);
	});
}