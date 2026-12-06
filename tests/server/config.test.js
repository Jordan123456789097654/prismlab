import { test } from "node:test";
import assert from "node:assert/strict";
import { parseConfigText, ConfigError, SCHEMA } from "../../server/config.js";

test("defaults when empty text", () => {
	const { settings, addons } = parseConfigText("");
	assert.equal(settings.port, 8080);
	assert.equal(settings.host, "0.0.0.0");
	assert.equal(settings.demo_enabled, true);
	assert.equal(settings.log_level, "full");
	assert.deepEqual(addons, {});
});

test("parses a valid key-value pair", () => {
	const { settings } = parseConfigText("port = 9000");
	assert.equal(settings.port, 9000);
});

test("unknown key throws ConfigError", () => {
	assert.throws(() => parseConfigText("not_a_key = value"), ConfigError);
});

test("bad number format throws ConfigError", () => {
	assert.throws(() => parseConfigText("port = abc"), ConfigError);
});

test("number below min throws ConfigError", () => {
	assert.throws(() => parseConfigText("port = 0"), ConfigError);
});

test("number above max throws ConfigError", () => {
	assert.throws(() => parseConfigText("port = 99999"), ConfigError);
});

test("yesno true values", () => {
	for (const v of ["yes", "true", "on"]) {
		const { settings } = parseConfigText(`demo_enabled = ${v}`);
		assert.equal(settings.demo_enabled, true, `failed for ${v}`);
	}
});

test("yesno false values", () => {
	for (const v of ["no", "false", "off"]) {
		const { settings } = parseConfigText(`demo_enabled = ${v}`);
		assert.equal(settings.demo_enabled, false, `failed for ${v}`);
	}
});

test("invalid yesno throws ConfigError", () => {
	assert.throws(() => parseConfigText("demo_enabled = maybe"), ConfigError);
});

test("choice valid value accepted", () => {
	const { settings } = parseConfigText("log_level = basic");
	assert.equal(settings.log_level, "basic");
});

test("choice invalid value throws ConfigError", () => {
	assert.throws(() => parseConfigText("log_level = verbose"), ConfigError);
});

test("env var expansion works in addon sections", () => {
	process.env.__PRISM_TEST_VAR__ = "expanded_value";
	const { addons } = parseConfigText("[my-addon]\nfoo = ${__PRISM_TEST_VAR__}");
	assert.equal(addons["my-addon"].foo, "expanded_value");
	delete process.env.__PRISM_TEST_VAR__;
});

test("missing env var in addon section expands to empty string", () => {
	delete process.env.__PRISM_MISSING_VAR__;
	const { addons } = parseConfigText("[my-addon]\nfoo = ${__PRISM_MISSING_VAR__}");
	assert.equal(addons["my-addon"].foo, "");
});

test("addon sections are parsed separately", () => {
	const { settings, addons } = parseConfigText("[my-addon]\nfoo = bar\nbaz = 42");
	assert.deepEqual(addons["my-addon"], { foo: "bar", baz: "42" });
	// No top-level setting polluted
	assert.ok(!("foo" in settings));
});

test("PRISM_ env override wins over config file", () => {
	process.env.PRISM_PORT = "7777";
	const { settings } = parseConfigText("port = 9999");
	assert.equal(settings.port, 7777);
	delete process.env.PRISM_PORT;
});

test("comments and blank lines are ignored", () => {
	const { settings } = parseConfigText("# comment\n\nport = 1234\n# another");
	assert.equal(settings.port, 1234);
});

test("line without = throws ConfigError", () => {
	assert.throws(() => parseConfigText("port 1234"), ConfigError);
});
