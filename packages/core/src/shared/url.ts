import { PREFIX } from "./url-prefix";

export { PREFIX };

/**
 * Versioned URL codec. An encoded URL is `<version char><payload>`; version
 * "1" is the unpadded base64url of the URL's UTF-8 bytes. The payload is
 * always path-safe (`A-Za-z0-9_-`), so it survives servers, proxies and the
 * URL parser untouched - IPv6 hosts, `%`, `?`, `#` and unicode included.
 * A new scheme gets a new version char; old links keep decoding.
 */
export const CODEC_VERSION = "1";

export class UnknownCodecVersionError extends Error {
	readonly version: string;
	constructor(version: string) {
		super(
			`unknown PrismLab URL codec version ${JSON.stringify(version)} (this build understands ${JSON.stringify(CODEC_VERSION)})`
		);
		this.name = "UnknownCodecVersionError";
		this.version = version;
	}
}

const ALPHABET =
	"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const LOOKUP: Record<string, number> = Object.create(null);
for (let i = 0; i < ALPHABET.length; i++) LOOKUP[ALPHABET[i]] = i;

function utf8Encode(s: string): Uint8Array {
	return new TextEncoder().encode(s);
}

function base64urlEncode(bytes: Uint8Array): string {
	let out = "";
	let i = 0;
	for (; i + 2 < bytes.length; i += 3) {
		const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
		out +=
			ALPHABET[n >> 18] +
			ALPHABET[(n >> 12) & 63] +
			ALPHABET[(n >> 6) & 63] +
			ALPHABET[n & 63];
	}
	const rest = bytes.length - i;
	if (rest === 1) {
		const n = bytes[i] << 16;
		out += ALPHABET[n >> 18] + ALPHABET[(n >> 12) & 63];
	} else if (rest === 2) {
		const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
		out += ALPHABET[n >> 18] + ALPHABET[(n >> 12) & 63] + ALPHABET[(n >> 6) & 63];
	}
	return out;
}

function base64urlDecode(s: string): Uint8Array {
	if (s.length % 4 === 1) throw new Error("malformed PrismLab URL payload");
	const out = new Uint8Array(Math.floor((s.length * 3) / 4));
	let o = 0;
	let acc = 0;
	let bits = 0;
	for (let i = 0; i < s.length; i++) {
		const v = LOOKUP[s[i]];
		if (v === undefined) throw new Error("malformed PrismLab URL payload");
		acc = (acc << 6) | v;
		bits += 6;
		if (bits >= 8) {
			bits -= 8;
			out[o++] = (acc >> bits) & 0xff;
			acc &= (1 << bits) - 1;
		}
	}
	return out.subarray(0, o);
}

/** Encode a URL to its versioned form (no prefix). */
export function encodeUrl(url: string): string {
	return CODEC_VERSION + base64urlEncode(utf8Encode(url));
}

/** Decode a versioned form. Throws {@link UnknownCodecVersionError} on an unknown version. */
export function decodeUrl(encoded: string): string {
	const version = encoded.slice(0, 1);
	if (version !== CODEC_VERSION) throw new UnknownCodecVersionError(version);
	const bytes = base64urlDecode(encoded.slice(1));
	return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

/** Whether a path (or a full URL) is under {@link PREFIX}. */
export function isPrefixed(pathOrUrl: string): boolean {
	return prefixIndex(pathOrUrl) !== -1;
}

function prefixIndex(s: string): number {
	if (s.startsWith(PREFIX)) return 0;
	const m = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/[^/?#]*/.exec(s);
	if (m && s.startsWith(PREFIX, m[0].length)) return m[0].length;
	return -1;
}

/**
 * The encoded part of a prefixed path or URL, without the prefix, query or
 * fragment - or null when it is not prefixed.
 */
export function stripPrefix(pathOrUrl: string): string | null {
	const at = prefixIndex(pathOrUrl);
	if (at === -1) return null;
	const rest = pathOrUrl.slice(at + PREFIX.length);
	const end = rest.search(/[?#/]/);
	return end === -1 ? rest : rest.slice(0, end);
}

/** `PREFIX + encodeUrl(url)` */
export function toPrefixedPath(url: string): string {
	return PREFIX + encodeUrl(url);
}

/** The real URL a prefixed path or URL stands for; throws if unprefixed or of an unknown version. */
export function fromPrefixedPath(pathOrUrl: string): string {
	const enc = stripPrefix(pathOrUrl);
	if (enc === null) throw new Error(`not a PrismLab prefixed URL: ${pathOrUrl}`);
	return decodeUrl(enc);
}
