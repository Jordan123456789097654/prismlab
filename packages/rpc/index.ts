export type RpcDescription = {
	[method: string]: [args: any, returnType: any] | [args: any] | [];
};

export type MethodsDefinition<Description extends RpcDescription> = {
	[Method in keyof Description]: (
		...args: Description[Method] extends [infer A, ...any[]] ? [A] : []
	) => Description[Method] extends [any, infer R]
		? Promise<[R, Transferable[]]>
		: Promise<void>;
};

export type RpcErrorKind = "timeout" | "remote" | "send" | "unknown-method";

/** Every RPC failure is one of these: it always names the request id and message. */
export class RpcError extends Error {
	constructor(
		public readonly kind: RpcErrorKind,
		public readonly requestId: number | string,
		public readonly method: string,
		detail: string
	) {
		super(`rpc ${kind} (id=${requestId}, message=${method}): ${detail}`);
		this.name = "RpcError";
	}
}

export type RpcOptions = {
	/** ms before an unanswered request rejects; 0 disables. Default 30000. */
	timeoutMs?: number;
	/** Receives diagnostics such as ignored responses. Default console.warn. */
	log?: (message: string) => void;
};

export const DEFAULT_RPC_TIMEOUT_MS = 30000;

type Pending = {
	method: string;
	resolve: (value: any) => void;
	reject: (reason?: any) => void;
	timer?: ReturnType<typeof setTimeout>;
};

export class RpcHelper<
	Local extends RpcDescription,
	Remote extends RpcDescription,
> {
	counter: number = 0;
	promiseCallbacks: Map<number, Pending> = new Map();
	private timeoutMs: number;
	private log: (message: string) => void;

	constructor(
		private methods: MethodsDefinition<Local>,
		private id: string,
		private sendRaw: (data: any, transfer: Transferable[]) => void,
		options: RpcOptions = {}
	) {
		this.timeoutMs = options.timeoutMs ?? DEFAULT_RPC_TIMEOUT_MS;
		this.log = options.log ?? ((m) => console.warn(m));
	}

	recieve(data: any) {
		if (data === undefined || data === null || typeof data !== "object") return;
		const dt = data[this.id];
		if (dt === undefined || dt === null || typeof dt !== "object") return;

		const type = dt.$type;

		if (type === "response") {
			const token = dt.$token;
			const cb = this.promiseCallbacks.get(token);
			if (!cb) {
				this.log(
					`rpc "${this.id}": ignored response with unknown id=${String(token)}`
				);
				return;
			}
			this.promiseCallbacks.delete(token);
			if (cb.timer !== undefined) clearTimeout(cb.timer);
			if (dt.$error !== undefined) {
				cb.reject(new RpcError("remote", token, cb.method, String(dt.$error)));
			} else {
				cb.resolve(dt.$data);
			}
		} else if (type === "request") {
			const method = dt.$method as string;
			const respond = (payload: object, transfer: Transferable[]) =>
				this.sendRaw(
					{ [this.id]: { $type: "response", $token: dt.$token, ...payload } },
					transfer
				);
			const fail = (err: unknown) => {
				const detail =
					err instanceof Error ? err.message : String(err ?? "Unknown error");
				console.error(err);
				respond({ $error: detail || "Unknown error" }, []);
			};
			const fn = (this.methods as any)[method];
			if (typeof fn !== "function") {
				fail(new RpcError("unknown-method", dt.$token, method, "no such method"));
				return;
			}
			let result: Promise<any>;
			try {
				result = Promise.resolve(fn(dt.$args));
			} catch (e) {
				fail(e);
				return;
			}
			result
				.then((r: any) => respond({ $data: r?.[0] }, r?.[1] ?? []))
				.catch(fail);
		}
	}

	/** Correctly spelled alias of recieve. */
	receive(data: any) {
		this.recieve(data);
	}

	call<Method extends keyof Remote>(
		method: Method,
		args: Remote[Method][0],
		transfer: Transferable[] = []
	): Promise<Remote[Method][1]> {
		const token = this.counter++;
		const name = String(method);
		return new Promise((resolve, reject) => {
			const pending: Pending = { method: name, resolve, reject };
			if (this.timeoutMs > 0) {
				pending.timer = setTimeout(() => {
					this.promiseCallbacks.delete(token);
					reject(
						new RpcError(
							"timeout",
							token,
							name,
							`no response after ${this.timeoutMs}ms`
						)
					);
				}, this.timeoutMs);
			}
			this.promiseCallbacks.set(token, pending);
			try {
				this.sendRaw(
					{
						[this.id]: {
							$type: "request",
							$method: method,
							$args: args,
							$token: token,
						},
					},
					transfer
				);
			} catch (e) {
				this.promiseCallbacks.delete(token);
				if (pending.timer !== undefined) clearTimeout(pending.timer);
				reject(
					new RpcError(
						"send",
						token,
						name,
						e instanceof Error ? e.message : String(e)
					)
				);
			}
		});
	}
}
