/** Minimal promise wrapper over IndexedDB; takes the factory so tests can inject fake-indexeddb. */

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () =>
			reject(request.error ?? new Error("IndexedDB request failed"));
	});
}

export function transactionDone(transaction: IDBTransaction): Promise<void> {
	return new Promise<void>((resolve, reject) => {
		transaction.oncomplete = () => resolve();
		transaction.onabort = () =>
			reject(transaction.error ?? new Error("IndexedDB transaction aborted"));
		transaction.onerror = () =>
			reject(transaction.error ?? new Error("IndexedDB transaction failed"));
	});
}

export class KvStore {
	private dbPromise: Promise<IDBDatabase> | null = null;

	constructor(
		private factory: IDBFactory,
		private dbName: string,
		private storeName: string
	) {}

	private open(): Promise<IDBDatabase> {
		if (!this.dbPromise) {
			this.dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
				const request = this.factory.open(this.dbName, 1);
				request.onupgradeneeded = () => {
					const db = request.result;
					if (!db.objectStoreNames.contains(this.storeName)) {
						db.createObjectStore(this.storeName);
					}
				};
				request.onsuccess = () => resolve(request.result);
				request.onerror = () => {
					this.dbPromise = null;
					reject(
						request.error ??
							new Error(`Failed to open IndexedDB "${this.dbName}"`)
					);
				};
			});
		}
		return this.dbPromise;
	}

	async get<T>(key: string): Promise<T | undefined> {
		const db = await this.open();
		const tx = db.transaction(this.storeName, "readonly");
		const value = await requestToPromise(tx.objectStore(this.storeName).get(key));
		await transactionDone(tx);
		return value as T | undefined;
	}

	/** Atomic read-modify-write inside one readwrite transaction. */
	async update<T>(key: string, fn: (current: T | undefined) => T): Promise<T> {
		const db = await this.open();
		const tx = db.transaction(this.storeName, "readwrite");
		const store = tx.objectStore(this.storeName);
		const current = (await requestToPromise(store.get(key))) as T | undefined;
		const next = fn(current);
		store.put(next, key);
		await transactionDone(tx);
		return next;
	}

	/** Close the connection, as when the browser stops the worker. */
	async close(): Promise<void> {
		if (!this.dbPromise) return;
		const db = await this.dbPromise.catch(() => null);
		db?.close();
		this.dbPromise = null;
	}
}
