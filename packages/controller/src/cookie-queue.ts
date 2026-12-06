/**
 * One FIFO queue per key (the key is an origin). Tasks for the same key run
 * strictly one after another, so a cookie write and a read for the same origin
 * can never interleave; different origins proceed in parallel.
 */
export class KeyedQueue {
	private tails = new Map<string, Promise<unknown>>();

	run<T>(key: string, task: () => Promise<T> | T): Promise<T> {
		const prev = this.tails.get(key) ?? Promise.resolve();
		// a failed predecessor must not poison the queue
		const result = prev.catch(() => {}).then(task);
		const tail = result.catch(() => {});
		this.tails.set(key, tail);
		void tail.then(() => {
			if (this.tails.get(key) === tail) this.tails.delete(key);
		});
		return result;
	}

	get size(): number {
		return this.tails.size;
	}
}

export function originOf(url: string): string {
	try {
		return new URL(url).origin;
	} catch {
		return "null";
	}
}

/** Cookie access serialised per origin. */
export class CookieSyncQueue {
	private queue = new KeyedQueue();

	write<T>(origin: string, task: () => Promise<T> | T): Promise<T> {
		return this.queue.run(origin, task);
	}

	read<T>(origin: string, task: () => Promise<T> | T): Promise<T> {
		return this.queue.run(origin, task);
	}

	/** Run `task` per origin for entries of `{ url }`, grouped so each origin's batch is one queued unit. */
	writeEntries<E extends { url: string }>(
		entries: E[],
		task: (origin: string, group: E[]) => Promise<void> | void
	): Promise<void[]> {
		const groups = new Map<string, E[]>();
		for (const e of entries) {
			const o = originOf(e.url);
			let g = groups.get(o);
			if (!g) groups.set(o, (g = []));
			g.push(e);
		}
		return Promise.all(
			[...groups].map(([o, g]) => this.write(o, () => task(o, g)))
		);
	}
}
