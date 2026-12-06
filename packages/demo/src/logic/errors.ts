// Maps API error codes to friendly page content. Pure.

export type ErrorInfo = { code: string; title: string; message: string; canRetry: boolean };

const KNOWN: Record<string, { title: string; message: string }> = {
	blocked: {
		title: "This site is blocked",
		message: "The server operator has blocked this address, so PrismLab will not load it.",
	},
	private_address: {
		title: "Private addresses are not allowed",
		message: "This address points to a private network. PrismLab only opens public websites.",
	},
	upstream_unreachable: {
		title: "Can't reach this site",
		message: "The site could not be reached. It may be down, or the address may be wrong.",
	},
	upstream_timeout: {
		title: "The site took too long",
		message: "The site did not answer in time. Try again in a moment.",
	},
	payload_too_large: {
		title: "That page is too large",
		message: "The response is bigger than this server allows, so it was not loaded.",
	},
	too_many_redirects: {
		title: "Too many redirects",
		message: "The site keeps redirecting and never settles on a page.",
	},
	rate_limited: {
		title: "Slow down a little",
		message: "You have made too many requests in a short time. Wait a moment, then try again.",
	},
};

export const ERROR_CODES = Object.keys(KNOWN);

export function mapError(code: string | null | undefined): ErrorInfo {
	const c = code ?? "unknown";
	const k = Object.prototype.hasOwnProperty.call(KNOWN, c) ? KNOWN[c] : undefined;
	if (k) return { code: c, ...k, canRetry: true };
	return {
		code: c,
		title: "Something went wrong",
		message: "The page could not be loaded. Please try again.",
		canRetry: true,
	};
}

/** Extract {"error":{"code"}} from a response body; null if it is not an API error. */
export function parseErrorBody(text: string): string | null {
	try {
		const data = JSON.parse(text);
		const code = data?.error?.code;
		return typeof code === "string" && code ? code : null;
	} catch {
		return null;
	}
}
