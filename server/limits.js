// Per-IP rate limit (requests per minute) and concurrent connection cap.
// Both live in memory, so they reset when the server restarts.

export function createLimiter({ perMinute, maxConnections }) {
	const windows = new Map(); // ip -> { start, count }
	const open = new Map(); // ip -> open connection count

	function check(ip) {
		const now = Date.now();
		let w = windows.get(ip);
		if (!w || now - w.start >= 60_000) {
			w = { start: now, count: 0 };
			windows.set(ip, w);
		}
		w.count += 1;
		const remaining = Math.max(0, perMinute - w.count);
		const resetSeconds = Math.ceil((w.start + 60_000 - now) / 1000);
		return { allowed: w.count <= perMinute, limit: perMinute, remaining, resetSeconds };
	}

	function acquire(ip) {
		const n = open.get(ip) ?? 0;
		if (n >= maxConnections) return false;
		open.set(ip, n + 1);
		return true;
	}

	function release(ip) {
		const n = (open.get(ip) ?? 1) - 1;
		if (n <= 0) open.delete(ip);
		else open.set(ip, n);
	}

	// Drop old windows so memory does not grow without limit.
	const sweep = setInterval(() => {
		const cutoff = Date.now() - 60_000;
		for (const [ip, w] of windows) if (w.start < cutoff) windows.delete(ip);
	}, 60_000);
	sweep.unref();

	return { check, acquire, release };
}
