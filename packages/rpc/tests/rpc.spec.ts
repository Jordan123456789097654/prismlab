import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RpcError, RpcHelper } from "../index";

type A = { ping: [string, string] };

function pair(opts = {}) {
	const logs: string[] = [];
	let a: RpcHelper<A, A>, b: RpcHelper<A, A>;
	const drop = { on: false };
	a = new RpcHelper<A, A>(
		{ ping: async (s: string) => [s + "!", []] } as any,
		"t",
		(d) => b.recieve(d),
		{ log: (m) => logs.push(m), ...opts }
	);
	b = new RpcHelper<A, A>(
		{ ping: async (s: string) => [s + "?", []] } as any,
		"t",
		(d) => {
			if (!drop.on) a.recieve(d);
		},
		{ log: (m) => logs.push(m), ...opts }
	);
	return { a, b, logs, drop };
}

describe("rpc", () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it("round trips", async () => {
		const { a } = pair();
		await expect(a.call("ping", "x")).resolves.toBe("x?");
	});

	it("times out with request id and message name", async () => {
		const { a, drop } = pair({ timeoutMs: 100 });
		drop.on = true;
		const p = a.call("ping", "x");
		const assertion = expect(p).rejects.toSatisfy((e: unknown) => {
			return (
				e instanceof RpcError &&
				e.kind === "timeout" &&
				e.requestId === 0 &&
				e.method === "ping" &&
				e.message.includes("id=0") &&
				e.message.includes("message=ping")
			);
		});
		await vi.advanceTimersByTimeAsync(101);
		await assertion;
		expect(a.promiseCallbacks.size).toBe(0);
	});

	it("ignores and logs a response with unknown id", async () => {
		const { a, logs } = pair();
		a.recieve({ t: { $type: "response", $token: 999, $data: 1 } });
		expect(logs).toHaveLength(1);
		expect(logs[0]).toContain("unknown id=999");
		expect(a.promiseCallbacks.size).toBe(0);
	});

	it("remote errors carry id and message name", async () => {
		const { a, b } = pair();
		const err = vi.spyOn(console, "error").mockImplementation(() => {});
		(b as any).methods.ping = async () => {
			throw new Error("boom");
		};
		const p = a.call("ping", "x");
		await expect(p).rejects.toMatchObject({
			kind: "remote",
			requestId: 0,
			method: "ping",
		});
		await expect(a.call("ping", "x")).rejects.toThrow(/id=1, message=ping.*boom/);
		err.mockRestore();
	});

	it("send failures carry id and name", async () => {
		const a = new RpcHelper<A, A>({} as any, "t", () => {
			throw new Error("closed");
		});
		await expect(a.call("ping", "x")).rejects.toThrow(/id=0, message=ping.*closed/);
	});
});
