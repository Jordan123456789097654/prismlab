import { describe, expect, it } from "vitest";
import {
	CONTROLLER_CHANNEL_NAME,
	CONTROLLER_DB_NAME,
	CONTROLLER_GLOBAL,
	COOKIE_STATE_KEY,
	STATE_STORE_NAME,
	SW_STATE_KEY,
} from "../src/names";
import { PREFIX } from "../../core/src/shared/url-prefix";

describe("PrismLab names and prefix", () => {
	it("uses PrismLab global, storage, and channel names", () => {
		expect(CONTROLLER_GLOBAL).toBe("$prismlabController");
		expect(CONTROLLER_DB_NAME).toBe("__prismlab_controller");
		expect(CONTROLLER_CHANNEL_NAME).toBe("__prismlab_controller_channel");
		expect(STATE_STORE_NAME).toBe("state");
		expect(COOKIE_STATE_KEY).toBe("cookies");
		expect(SW_STATE_KEY).toBe("sw");
	});

	it("uses the shared PrismLab URL prefix", () => {
		expect(PREFIX).toBe("/~/pl/");
	});
});
