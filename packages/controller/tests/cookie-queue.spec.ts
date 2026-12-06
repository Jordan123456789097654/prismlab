import { describe, expect, it } from "vitest";
import { CookieSyncQueue } from "../src/cookie-queue";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("CookieSyncQueue", () => {
	it("serializes writes and reads for the same origin without interleaving", async () => {
		const queue = new CookieSyncQueue();
		const events: string[] = [];
		let active = 0;
		let maxActive = 0;

		const track = async (label: string, ms: number) => {
			active++;
			maxActive = Math.max(maxActive, active);
			events.push(`start:${label}`);
			await delay(ms);
			events.push(`end:${label}`);
			active--;
			return label;
		};

		const w1 = queue.write("https://a.example", () => track("w1", 25));
		const r1 = queue.read("https://a.example", () => track("r1", 10));
		const w2 = queue.write("https://a.example", () => track("w2", 5));

		const results = await Promise.all([w1, r1, w2]);
		expect(results).toEqual(["w1", "r1", "w2"]);
		expect(maxActive).toBe(1);
		expect(events).toEqual([
			"start:w1",
			"end:w1",
			"start:r1",
			"end:r1",
			"start:w2",
			"end:w2",
		]);
	});

	it("does not poison the origin queue when a task rejects", async () => {
		const queue = new CookieSyncQueue();
		await expect(
			queue.write("https://a.example", async () => {
				throw new Error("write failed");
			})
		).rejects.toThrow("write failed");

		const value = await queue.read("https://a.example", () => "recovered");
		expect(value).toBe("recovered");
	});

	it("allows different origins to run concurrently", async () => {
		const queue = new CookieSyncQueue();
		let releaseA!: () => void;
		const gateA = new Promise<void>((r) => (releaseA = r));

		const aPending = queue.write("https://a.example", () => gateA);
		const bDone = await queue.read("https://b.example", () => "b-ok");
		expect(bDone).toBe("b-ok");

		releaseA();
		await aPending;
	});

	it("groups writeEntries by origin and preserves order within each origin", async () => {
		const queue = new CookieSyncQueue();
		const seen: Array<{ origin: string; urls: string[] }> = [];

		await queue.writeEntries(
			[
				{ url: "https://one.example/a" },
				{ url: "https://two.example/x" },
				{ url: "https://one.example/b" },
			],
			(origin, group) => {
				seen.push({ origin, urls: group.map((g) => g.url) });
			}
		);

		expect(seen).toEqual([
			{
				origin: "https://one.example",
				urls: ["https://one.example/a", "https://one.example/b"],
			},
			{
				origin: "https://two.example",
				urls: ["https://two.example/x"],
			},
		]);
	});
});
