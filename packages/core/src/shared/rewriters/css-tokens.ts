/**
 * A CSS tokenizer-driven URL finder (https://drafts.csswg.org/css-syntax-3/#tokenization).
 * It only recognises what matters for URLs - comments, strings, `url()`,
 * `@import`, `image-set()` - and copies everything else through untouched, so
 * a `url(` inside a comment or a string is never rewritten, and escapes,
 * whitespace and quoting are read the way the browser reads them.
 *
 * Pure: no imports, so it runs the same in a document, a worker and a test.
 */

export type CssUrlKind = "url" | "import" | "image-set";

const isWs = (c: string) =>
	c === " " || c === "\t" || c === "\n" || c === "\r" || c === "\f";
const isHex = (c: string) => /^[0-9a-fA-F]$/.test(c);
const isNameChar = (c: string) =>
	/^[a-zA-Z0-9_-]$/.test(c) || c.charCodeAt(0) >= 0x80 || c === "\\";

/** Read one escape starting at the backslash at `i`. Returns [text, next index]. */
function readEscape(css: string, i: number): [string, number] {
	// css[i] === "\\"
	if (i + 1 >= css.length) return ["\uFFFD", i + 1];
	const c = css[i + 1];
	if (isHex(c)) {
		let j = i + 1;
		let hex = "";
		while (j < css.length && hex.length < 6 && isHex(css[j])) hex += css[j++];
		// a single whitespace after a hex escape belongs to it
		if (j < css.length && isWs(css[j])) {
			if (css[j] === "\r" && css[j + 1] === "\n") j++;
			j++;
		}
		let cp = parseInt(hex, 16);
		if (cp === 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) cp = 0xfffd;
		return [String.fromCodePoint(cp), j];
	}
	return [c, i + 2];
}

/**
 * Read a string whose opening quote is at `i`. Returns the decoded value, the
 * index after the closing quote, and whether it was terminated properly (an
 * unescaped newline makes it a bad string, which is left alone).
 */
function readString(
	css: string,
	i: number
): { value: string; end: number; ok: boolean } {
	const quote = css[i];
	let j = i + 1;
	let value = "";
	while (j < css.length) {
		const c = css[j];
		if (c === quote) return { value, end: j + 1, ok: true };
		if (c === "\n" || c === "\r" || c === "\f")
			return { value, end: j, ok: false };
		if (c === "\\") {
			if (j + 1 >= css.length) {
				j++;
				continue;
			}
			// an escaped newline is a line continuation
			if (css[j + 1] === "\n" || css[j + 1] === "\f") {
				j += 2;
				continue;
			}
			if (css[j + 1] === "\r") {
				j += css[j + 2] === "\n" ? 3 : 2;
				continue;
			}
			const [t, next] = readEscape(css, j);
			value += t;
			j = next;
			continue;
		}
		value += c;
		j++;
	}
	// EOF inside a string closes it
	return { value, end: j, ok: true };
}

/** Serialize `value` as a CSS string with `quote`, escaping what would end or break it. */
export function serializeCssString(value: string, quote = '"'): string {
	let out = quote;
	for (const ch of value) {
		if (ch === quote || ch === "\\") out += "\\" + ch;
		else if (ch === "\n") out += "\\a ";
		else if (ch === "\r") out += "\\d ";
		else if (ch === "\f") out += "\\c ";
		else out += ch;
	}
	return out + quote;
}

function needsQuotes(url: string): boolean {
	return /[\s"'()\\\u0000-\u001f\u007f]/.test(url);
}

/** Skip whitespace and comments from `i`. */
function skipTrivia(css: string, i: number): number {
	for (;;) {
		while (i < css.length && isWs(css[i])) i++;
		if (css[i] === "/" && css[i + 1] === "*") {
			const end = css.indexOf("*/", i + 2);
			i = end === -1 ? css.length : end + 2;
		} else return i;
	}
}

/**
 * Walk `css`, calling `fn` with every URL it contains and substituting what it
 * returns (return the argument to keep it). Everything else is copied as is.
 */
export function mapCssUrls(
	css: string,
	fn: (url: string, kind: CssUrlKind) => string
): string {
	let out = "";
	let i = 0;
	let last = 0; // start of text not yet copied
	// one entry per open `(`: whether it is an image-set()
	const parens: boolean[] = [];
	// set right after `@import` so the next string token is its URL
	let importPending = false;

	const emit = (upTo: number, text: string, resume: number) => {
		out += css.slice(last, upTo) + text;
		last = resume;
	};

	while (i < css.length) {
		const c = css[i];

		if (c === "/" && css[i + 1] === "*") {
			const end = css.indexOf("*/", i + 2);
			i = end === -1 ? css.length : end + 2;
			continue;
		}

		if (c === '"' || c === "'") {
			const s = readString(css, i);
			const inImageSet = parens.length > 0 && parens[parens.length - 1];
			if (s.ok && (importPending || inImageSet)) {
				const kind: CssUrlKind = importPending ? "import" : "image-set";
				const next = fn(s.value, kind);
				if (next !== s.value) emit(i, serializeCssString(next, c), s.end);
			}
			importPending = false;
			i = s.end;
			continue;
		}

		if (c === "@") {
			let j = i + 1;
			let name = "";
			while (j < css.length && isNameChar(css[j]) && css[j] !== "\\") {
				name += css[j++];
			}
			if (name.toLowerCase() === "import") {
				const k = skipTrivia(css, j);
				importPending = true;
				i = k;
				continue;
			}
			i = j;
			continue;
		}

		if (
			isNameChar(c) &&
			!/[0-9]/.test(c) &&
			(c !== "\\" ||
				(i + 1 < css.length &&
					css[i + 1] !== "\n" &&
					css[i + 1] !== "\r" &&
					css[i + 1] !== "\f"))
		) {
			// an identifier; is it `url(` or `image-set(`?
			let j = i;
			let name = "";
			while (j < css.length && isNameChar(css[j])) {
				if (css[j] === "\\") {
					const [t, nx] = readEscape(css, j);
					name += t;
					j = nx;
				} else name += css[j++];
			}
			const lower = name.toLowerCase();
			if (css[j] === "(") {
				if (lower === "url") {
					const k = skipTrivia(css, j + 1);
					if (css[k] === '"' || css[k] === "'") {
						// url("...") - a function token whose argument is a string
						const quote = css[k];
						const s = readString(css, k);
						const close = skipTrivia(css, s.end);
						if (s.ok && css[close] === ")") {
							const next = fn(s.value, importPending ? "import" : "url");
							if (next !== s.value)
								emit(k, serializeCssString(next, quote), s.end);
							i = close + 1;
						} else {
							// malformed: leave it
							i = s.end;
						}
						importPending = false;
						continue;
					}
					// unquoted: read to the closing paren
					let m = k;
					let value = "";
					let bad = false;
					while (m < css.length) {
						const d = css[m];
						if (d === ")") break;
						if (isWs(d)) {
							const n = skipTrivia(css, m);
							if (css[n] !== ")" && n < css.length) bad = true;
							m = n;
							break;
						}
						if (d === '"' || d === "'" || d === "(") {
							bad = true;
							m++;
							continue;
						}
						if (d === "\\") {
							const [t, nx] = readEscape(css, m);
							value += t;
							m = nx;
							continue;
						}
						value += d;
						m++;
					}
					// find the closing paren of a bad-url too
					while (m < css.length && css[m] !== ")") {
						if (css[m] === "\\") m = readEscape(css, m)[1];
						else m++;
					}
					if (!bad && css[m] === ")") {
						const next = fn(value, importPending ? "import" : "url");
						if (next !== value) {
							emit(
								k,
								needsQuotes(next) ? serializeCssString(next) : next,
								m
							);
						}
					}
					importPending = false;
					i = m < css.length ? m + 1 : m;
					continue;
				}
				// any other function
				parens.push(lower === "image-set" || lower === "-webkit-image-set");
				importPending = false;
				i = j + 1;
				continue;
			}
			i = j;
			continue;
		}

		if (c === "(") parens.push(false);
		else if (c === ")") parens.pop();
		else if (c === ";" || c === "{") importPending = false;
		i++;
	}
	return out + css.slice(last);
}
