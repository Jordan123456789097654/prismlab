export type WorkerUrlOptions = {
	/** Tab prefix, e.g. the shared PrismLab prefix plus the tab id. Must end in "/". */
	prefix: string;
	/** Codec applied to the absolute target url. */
	encode: (url: string) => string;
	/** Document base used to resolve relative urls. */
	base: string;
};

/**
 * Turn the url a page passed to `new Worker(url)` into a proxied one.
 * Relative urls resolve against the page's real (unproxied) base; urls that
 * already carry the prefix, and blob:/data: urls, are left alone.
 */
export function rewriteWorkerUrl(
	input: string | URL,
	opts: WorkerUrlOptions
): string {
	const raw = String(input);
	if (/^(blob|data):/i.test(raw)) return raw;
	const abs = new URL(raw, opts.base);
	if (abs.pathname.startsWith(opts.prefix) && abs.origin === new URL(opts.base).origin) {
		return abs.href;
	}
	return opts.prefix + opts.encode(abs.href);
}

/**
 * Replace `Worker` on `scope` with a subclass that proxies its url.
 * Returns a function restoring the original.
 */
export function installWorkerProxy(
	scope: { Worker: typeof Worker },
	opts: WorkerUrlOptions
): () => void {
	const Original = scope.Worker;
	const Proxied: typeof Worker = new Proxy(Original, {
		construct(target, args: [string | URL, WorkerOptions?], newTarget): Worker {
			const [url, options] = args;
			return Reflect.construct(
				target,
				[rewriteWorkerUrl(url, opts), options],
				(newTarget === Proxied ? target : newTarget) as typeof Worker
			);
		},
	});
	scope.Worker = Proxied;
	return () => {
		scope.Worker = Original;
	};
}
