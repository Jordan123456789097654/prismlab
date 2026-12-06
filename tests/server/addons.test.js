import { test } from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { parseHeader, AddonHost } from "../../server/addons.js";
import { createLogger } from "../../server/log.js";

// Suppress log output during tests.
const log = createLogger("none");

function tmpDir() {
	return fs.mkdtempSync(path.join(os.tmpdir(), "prism-addons-test-"));
}

function writeAddon(dir, name, content) {
	fs.writeFileSync(path.join(dir, name), content, "utf8");
}

function makeAddonSrc(id, extra = "") {
	return `/*\n * name: ${id}\n * version: 1.0.0\n */\nexport default function(prism) { ${extra} }\n`;
}

// ── parseHeader ───────────────────────────────────────────────────────────────

test("parseHeader returns all fields", () => {
	const src = `/*\n * name: My Addon\n * version: 2.1.0\n * description: Does things\n */\nexport default function() {}`;
	const h = parseHeader(src);
	assert.equal(h.name, "My Addon");
	assert.equal(h.version, "2.1.0");
	assert.equal(h.description, "Does things");
});

test("parseHeader returns null when no block comment", () => {
	assert.equal(parseHeader("// no block comment\nexport default function() {}"), null);
});

test("parseHeader returns null for empty string", () => {
	assert.equal(parseHeader(""), null);
});

// ── Missing header error ──────────────────────────────────────────────────────

test("missing header causes failed status", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "nohdr.js", "export default function(prism) {}");
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const addon = host.addons.get("nohdr");
		assert.equal(addon.status, "failed");
		assert.ok(addon.error.includes("missing header"), `error was: ${addon.error}`);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test("header missing name or version causes failed status", async () => {
	const dir = tmpDir();
	try {
		// Has description but no name or version
		writeAddon(dir, "partial.js", "/*\n * description: missing name\n */\nexport default function(prism) {}");
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const addon = host.addons.get("partial");
		assert.equal(addon.status, "failed");
		assert.ok(addon.error.includes("missing header"), `error was: ${addon.error}`);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

// ── Missing default export error ──────────────────────────────────────────────

test("missing default export causes failed status", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "noexport.js", "/*\n * name: NoExport\n * version: 1.0.0\n */\n// no export\n");
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const addon = host.addons.get("noexport");
		assert.equal(addon.status, "failed");
		assert.ok(addon.error.includes("missing default export"), `error was: ${addon.error}`);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test("non-function default export causes failed status", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "objexport.js", "/*\n * name: ObjExport\n * version: 1.0.0\n */\nexport default { not: 'a function' };\n");
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const addon = host.addons.get("objexport");
		assert.equal(addon.status, "failed");
		assert.ok(addon.error.includes("missing default export"), `error was: ${addon.error}`);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

// ── Alphabetical order ────────────────────────────────────────────────────────

test("addons load in alphabetical order by default", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "zebra.js", makeAddonSrc("zebra"));
		writeAddon(dir, "apple.js", makeAddonSrc("apple"));
		writeAddon(dir, "mango.js", makeAddonSrc("mango"));
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const ids = [...host.addons.keys()];
		assert.deepEqual(ids, ["apple", "mango", "zebra"]);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

// ── addon_order ───────────────────────────────────────────────────────────────

test("addon_order moves named addons to the front", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "alpha.js", makeAddonSrc("alpha"));
		writeAddon(dir, "beta.js", makeAddonSrc("beta"));
		writeAddon(dir, "gamma.js", makeAddonSrc("gamma"));
		const host = new AddonHost({ dir, order: ["gamma", "alpha"], settings: {}, log });
		await host.loadAll();
		const ids = [...host.addons.keys()];
		assert.equal(ids[0], "gamma");
		assert.equal(ids[1], "alpha");
		assert.equal(ids[2], "beta");
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test("addon_order with only some addons named, rest are alphabetical", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "cat.js", makeAddonSrc("cat"));
		writeAddon(dir, "ant.js", makeAddonSrc("ant"));
		writeAddon(dir, "bee.js", makeAddonSrc("bee"));
		const host = new AddonHost({ dir, order: ["bee"], settings: {}, log });
		await host.loadAll();
		const ids = [...host.addons.keys()];
		assert.equal(ids[0], "bee");
		// ant and cat are alphabetical after bee
		assert.deepEqual(ids.slice(1), ["ant", "cat"]);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

// ── Disabled addon ────────────────────────────────────────────────────────────

test("setEnabled disables an addon", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "foo.js", makeAddonSrc("foo"));
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		assert.equal(host.addons.get("foo").enabled, true);
		host.setEnabled("foo", false);
		assert.equal(host.addons.get("foo").enabled, false);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test("disabled addon route entry.enabled is false (by reference)", async () => {
	const dir = tmpDir();
	try {
		const src = makeAddonSrc("bar", "prism.server.route('GET', '/test', (req, res) => { res.end('ok'); });");
		writeAddon(dir, "bar.js", src);
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		assert.equal(host.routes.length, 1);
		assert.equal(host.routes[0].entry.enabled, true);
		host.setEnabled("bar", false);
		assert.equal(host.routes[0].entry.enabled, false);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test("setEnabled returns error for nonexistent addon", async () => {
	const host = new AddonHost({ dir: os.tmpdir(), order: [], settings: {}, log });
	const result = host.setEnabled("does_not_exist", false);
	assert.equal(result.error, "not_found");
});

test("setEnabled returns conflict for failed addon", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "broken.js", "export default function() {}"); // no header
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const result = host.setEnabled("broken", true);
		assert.equal(result.error, "conflict");
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

// ── Hook blocking (prism.server.onRequest) ────────────────────────────────────

test("onRequest hook that returns {block:true} causes runHooks to return it", async () => {
	const dir = tmpDir();
	try {
		const src = makeAddonSrc("blocker", "prism.server.onRequest(() => ({ block: true, status: 403, message: 'Nope' }));");
		writeAddon(dir, "blocker.js", src);
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const result = await host.runHooks("request", { url: "http://x.com", method: "GET", headers: {}, clientIp: "1.2.3.4" });
		assert.ok(result);
		assert.equal(result.block, true);
		assert.equal(result.status, 403);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test("hook that throws does not crash server; runHooks returns 500 block", async () => {
	const dir = tmpDir();
	try {
		const src = makeAddonSrc("thrower", "prism.server.onRequest(() => { throw new Error('boom'); });");
		writeAddon(dir, "thrower.js", src);
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const result = await host.runHooks("request", { url: "http://x.com", method: "GET", headers: {}, clientIp: "1.2.3.4" });
		assert.ok(result);
		assert.equal(result.block, true);
		assert.equal(result.status, 500);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test("non-blocking onRequest hook returns null from runHooks", async () => {
	const dir = tmpDir();
	try {
		const src = makeAddonSrc("pass", "prism.server.onRequest((req) => { req.headers['x-test'] = 'yes'; });");
		writeAddon(dir, "pass.js", src);
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const ctx = { url: "http://x.com", method: "GET", headers: {}, clientIp: "1.2.3.4" };
		const result = await host.runHooks("request", ctx);
		assert.equal(result, null);
		assert.equal(ctx.headers["x-test"], "yes");
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

// ── Demo UI registry ──────────────────────────────────────────────────────────

test("getDemoUi returns registered buttons from enabled addons", async () => {
	const dir = tmpDir();
	try {
		const src = makeAddonSrc("uiaddon", "prism.demo.addButton({ id: 'btn1', label: 'Test', onClick: () => {} });");
		writeAddon(dir, "uiaddon.js", src);
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		const ui = host.getDemoUi();
		assert.equal(ui.buttons.length, 1);
		assert.equal(ui.buttons[0].label, "Test");
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

test("getDemoUi excludes buttons from disabled addons", async () => {
	const dir = tmpDir();
	try {
		const src = makeAddonSrc("uiaddon2", "prism.demo.addButton({ id: 'btn1', label: 'Test', onClick: () => {} });");
		writeAddon(dir, "uiaddon2.js", src);
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		host.setEnabled("uiaddon2", false);
		const ui = host.getDemoUi();
		assert.equal(ui.buttons.length, 0);
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});

// ── A broken addon does not stop others from loading ─────────────────────────

test("a broken addon does not stop others from loading", async () => {
	const dir = tmpDir();
	try {
		writeAddon(dir, "broken.js", "this is not valid js }{{{");
		writeAddon(dir, "good.js", makeAddonSrc("good"));
		const host = new AddonHost({ dir, order: [], settings: {}, log });
		await host.loadAll();
		assert.equal(host.addons.get("broken").status, "failed");
		assert.equal(host.addons.get("good").status, "loaded");
	} finally {
		fs.rmSync(dir, { recursive: true, force: true });
	}
});
