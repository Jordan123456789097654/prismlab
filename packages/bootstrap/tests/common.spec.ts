import { describe, expect, it } from "vitest";
import { BOOTSTRAP_DB_NAME } from "../src/common";
import { CONTROLLER_GLOBAL } from "../../controller/src/names";

describe("bootstrap constants", () => {
	it("uses PrismLab names", () => {
		expect(BOOTSTRAP_DB_NAME).toBe("__prismlab_bootstrap");
		expect(CONTROLLER_GLOBAL).toBe("$prismlabController");
	});
});
