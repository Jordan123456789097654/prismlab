import { resolveInput, displayUrl, isInternal, INTERNAL_NEWTAB, INTERNAL_SETTINGS, SEARCH_ENGINES, isSearchEngine } from "./logic/address.ts";
import { HistoryStack } from "./logic/history.ts";
import { mapError, parseErrorBody, type ErrorInfo } from "./logic/errors.ts";
import { loadSettings, saveSettings, applyTheme, clearAllData, type Settings, type Theme } from "./settings.ts";
import { fetchStatus, fetchAddonUi, panelFor, type AddonUi } from "./services.ts";
import { createFrame, type ProxyFrame } from "./proxy.ts";

export const DISCLAIMER = "PrismLab is an unofficial, open source tool. Some sites will not work.";

type View = "start" | "settings" | "page" | "error" | "blocked";

type Tab = {
	id: number;
	history: HistoryStack;
	title: string;
	view: View;
	loading: boolean;
	error: ErrorInfo | null;
	iframe: HTMLIFrameElement;
	frame: ProxyFrame | null;
	frameReady: Promise<ProxyFrame> | null;
	loadTimer: number | undefined;
	token: number; // invalidates stale loads
	el: HTMLElement; // tab strip button
	pane: HTMLElement; // content container
	overlay: HTMLElement; // start/settings/error content
	banner: HTMLElement | null;
};

function h<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	attrs: Record<string, any> = {},
	...kids: (Node | string | null | undefined)[]
): HTMLElementTagNameMap[K] {
	const el = document.createElement(tag);
	for (const [k, v] of Object.entries(attrs)) {
		if (v == null || v === false) continue;
		if (k === "class") el.className = v;
		else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
		else el.setAttribute(k, v === true ? "" : String(v));
	}
	for (const k of kids) if (k != null) el.append(k);
	return el;
}

const ICONS = {
	back: "M15 18l-6-6 6-6",
	forward: "M9 6l6 6-6 6",
	reload: "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
	plus: "M12 5v14M5 12h14",
	close: "M6 6l12 12M18 6L6 18",
	gear: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
};
function icon(name: keyof typeof ICONS): SVGElement {
	const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	s.setAttribute("viewBox", "0 0 24 24");
	s.setAttribute("width", "20");
	s.setAttribute("height", "20");
	s.setAttribute("fill", "none");
	s.setAttribute("stroke", "currentColor");
	s.setAttribute("stroke-width", "2");
	s.setAttribute("stroke-linecap", "round");
	s.setAttribute("stroke-linejoin", "round");
	s.setAttribute("aria-hidden", "true");
	const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
	p.setAttribute("d", ICONS[name]);
	s.append(p);
	return s;
}

function wordmark(cls = ""): HTMLElement {
	return h("span", { class: `wordmark ${cls}` }, h("span", { class: "wm-prism" }, "Prism"), h("span", { class: "wm-lab" }, "Lab"));
}

export class Browser {
	private tabs: Tab[] = [];
	private active: Tab | null = null;
	private nextId = 1;
	private settings: Settings = loadSettings();
	private addonUi: AddonUi = { buttons: [], panels: [] };
	private openPanel: string | null = null;

	private tabStrip!: HTMLElement;
	private content!: HTMLElement;
	private input!: HTMLInputElement;
	private btnBack!: HTMLButtonElement;
	private btnForward!: HTMLButtonElement;
	private progress!: HTMLElement;
	private statusEl!: HTMLElement;
	private addonBar!: HTMLElement;
	private side!: HTMLElement;

	mount(root: HTMLElement): void {
		applyTheme(this.settings.theme);
		matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
			if (this.settings.theme === "system") applyTheme("system");
		});

		this.tabStrip = h("div", { class: "tabstrip", role: "tablist" });
		const newBtn = h("button", { class: "icon-btn new-tab", title: "New tab (Ctrl+T)", "aria-label": "New tab", onclick: () => this.newTab() }, icon("plus"));
		const strip = h("div", { class: "strip-row" }, wordmark("strip-mark"), this.tabStrip, newBtn);

		this.btnBack = h("button", { class: "icon-btn", title: "Back (Alt+Left)", "aria-label": "Back", onclick: () => this.goBack() }, icon("back"));
		this.btnForward = h("button", { class: "icon-btn", title: "Forward (Alt+Right)", "aria-label": "Forward", onclick: () => this.goForward() }, icon("forward"));
		const btnReload = h("button", { class: "icon-btn", title: "Reload", "aria-label": "Reload", onclick: () => this.reload() }, icon("reload"));
		this.input = h("input", {
			class: "address",
			type: "text",
			spellcheck: "false",
			autocomplete: "off",
			autocapitalize: "off",
			placeholder: "Search or enter address",
			"aria-label": "Address bar",
		});
		const form = h("form", { class: "address-form", onsubmit: (e: Event) => { e.preventDefault(); this.submitAddress(this.input.value); } }, this.input);
		this.addonBar = h("div", { class: "addon-bar" });
		const btnSettings = h("button", { class: "icon-btn", title: "Settings", "aria-label": "Settings", onclick: () => this.openInternal(INTERNAL_SETTINGS) }, icon("gear"));
		const toolbar = h("div", { class: "toolbar" }, this.btnBack, this.btnForward, btnReload, form, this.addonBar, btnSettings);

		this.progress = h("div", { class: "progress", role: "progressbar", "aria-label": "Loading", hidden: true });
		this.content = h("div", { class: "content" });
		this.side = h("aside", { class: "side", hidden: true, "aria-label": "Addon panel" });
		this.statusEl = h("div", { class: "status", role: "status" }, "Checking\u2026");
		const main = h("div", { class: "main" }, this.content, this.side);

		root.append(h("div", { class: "shell" }, strip, toolbar, this.progress, main, this.statusEl));

		document.addEventListener("keydown", (e) => this.onKey(e));
		this.newTab();
		void this.refreshStatus();
		void this.refreshAddons();
		setInterval(() => void this.refreshStatus(), 30000);
	}

	// ---------- keyboard ----------
	private onKey(e: KeyboardEvent): void {
		const k = e.key.toLowerCase();
		if (e.altKey && !e.ctrlKey && !e.metaKey) {
			if (e.key === "ArrowLeft") { e.preventDefault(); this.goBack(); }
			else if (e.key === "ArrowRight") { e.preventDefault(); this.goForward(); }
			return;
		}
		if (!(e.ctrlKey || e.metaKey)) return;
		if (k === "t" && !e.shiftKey) { e.preventDefault(); this.newTab(); }
		else if (k === "w") { e.preventDefault(); if (this.active) this.closeTab(this.active); }
		else if (k === "l") { e.preventDefault(); this.input.focus(); this.input.select(); }
		else if (e.key === "Tab") { e.preventDefault(); this.cycle(e.shiftKey ? -1 : 1); }
	}

	private cycle(dir: number): void {
		if (!this.active || this.tabs.length < 2) return;
		const i = this.tabs.indexOf(this.active);
		this.switchTo(this.tabs[(i + dir + this.tabs.length) % this.tabs.length]);
	}

	// ---------- tabs ----------
	newTab(url: string = INTERNAL_NEWTAB): Tab {
		const iframe = h("iframe", {
			class: "page-frame",
			title: "Page",
			allow: "fullscreen",
			sandbox: undefined,
		});
		const overlay = h("div", { class: "overlay scroll" });
		const pane = h("div", { class: "pane", hidden: true }, overlay, iframe);
		iframe.hidden = true;
		const tab: Tab = {
			id: this.nextId++,
			history: new HistoryStack(),
			title: "New tab",
			view: "start",
			loading: false,
			error: null,
			iframe,
			frame: null,
			frameReady: null,
			loadTimer: undefined,
			token: 0,
			el: h("div"),
			pane,
			overlay,
			banner: null,
		};
		iframe.addEventListener("load", () => this.onFrameLoad(tab));
		tab.el = this.buildTabEl(tab);
		this.tabs.push(tab);
		this.tabStrip.append(tab.el);
		this.content.append(pane);
		this.switchTo(tab);
		this.navigate(tab, url, true);
		tab.el.scrollIntoView?.({ inline: "nearest", block: "nearest" });
		if (url === INTERNAL_NEWTAB) this.input.focus();
		return tab;
	}

	private buildTabEl(tab: Tab): HTMLElement {
		const title = h("span", { class: "tab-title" }, tab.title);
		const close = h("button", {
			class: "tab-close",
			title: "Close tab (Ctrl+W)",
			"aria-label": "Close tab",
			onclick: (e: Event) => { e.stopPropagation(); this.closeTab(tab); },
		}, icon("close"));
		const el = h("div", { class: "tab", role: "tab", tabindex: "0", onclick: () => this.switchTo(tab), onkeydown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") this.switchTo(tab); } }, h("span", { class: "tab-spinner", hidden: true }), title, close);
		return el;
	}

	private updateTabEl(tab: Tab): void {
		(tab.el.querySelector(".tab-title") as HTMLElement).textContent = tab.title;
		(tab.el.querySelector(".tab-spinner") as HTMLElement).hidden = !tab.loading;
		tab.el.classList.toggle("active", tab === this.active);
		tab.el.setAttribute("aria-selected", String(tab === this.active));
	}

	switchTo(tab: Tab): void {
		this.active = tab;
		for (const t of this.tabs) {
			t.pane.hidden = t !== tab;
			this.updateTabEl(t);
		}
		tab.el.scrollIntoView?.({ inline: "nearest", block: "nearest" });
		this.syncToolbar();
	}

	closeTab(tab: Tab): void {
		const i = this.tabs.indexOf(tab);
		if (i < 0) return;
		clearTimeout(tab.loadTimer);
		tab.token++;
		this.tabs.splice(i, 1);
		tab.el.remove();
		tab.pane.remove();
		if (!this.tabs.length) { this.newTab(); return; }
		if (this.active === tab) this.switchTo(this.tabs[Math.min(i, this.tabs.length - 1)]);
	}

	private syncToolbar(): void {
		const t = this.active;
		if (!t) return;
		this.btnBack.disabled = !t.history.canBack;
		this.btnForward.disabled = !t.history.canForward;
		if (document.activeElement !== this.input) this.input.value = displayUrl(t.history.current ?? "");
		this.progress.hidden = !t.loading;
		document.title = t.title && t.title !== "New tab" ? `${t.title} \u2013 PrismLab` : "PrismLab";
	}

	// ---------- navigation ----------
	submitAddress(text: string): void {
		const t = this.active;
		if (!t) return;
		const r = resolveInput(text, this.settings.engine);
		if (r.kind === "empty") return;
		this.input.blur();
		this.navigate(t, r.url, true);
	}

	openInternal(url: string): void {
		if (this.active) this.navigate(this.active, url, true);
	}

	goBack(): void {
		const t = this.active;
		const u = t?.history.back();
		if (t && u) this.navigate(t, u, false);
	}
	goForward(): void {
		const t = this.active;
		const u = t?.history.forward();
		if (t && u) this.navigate(t, u, false);
	}
	reload(): void {
		const t = this.active;
		if (t?.history.current) this.navigate(t, t.history.current, false);
	}

	private navigate(tab: Tab, url: string, push: boolean): void {
		if (push) tab.history.push(url);
		tab.token++;
		clearTimeout(tab.loadTimer);
		tab.error = null;
		if (url === INTERNAL_NEWTAB) { tab.title = "New tab"; this.show(tab, "start"); }
		else if (url === INTERNAL_SETTINGS) { tab.title = "Settings"; this.show(tab, "settings"); }
		else void this.loadPage(tab, url);
		this.updateTabEl(tab);
		if (tab === this.active) this.syncToolbar();
	}

	private async loadPage(tab: Tab, url: string): Promise<void> {
		const token = tab.token;
		tab.loading = true;
		try { tab.title = new URL(url).hostname; } catch { tab.title = url; }
		this.show(tab, "page");
		this.updateTabEl(tab);
		if (tab === this.active) this.syncToolbar();
		try {
			tab.frameReady ??= createFrame(tab.iframe, (u) => this.onFrameUrl(tab, u));
			tab.frame = await tab.frameReady;
			if (token !== tab.token) return;
			tab.frame.go(url);
			// Safety net: never spin forever.
			tab.loadTimer = window.setTimeout(() => { if (token === tab.token && tab.loading) this.finishLoad(tab); }, 45000);
		} catch (err) {
			tab.frameReady = null;
			if (token !== tab.token) return;
			console.warn("PrismLab: proxy start failed", err);
			this.showError(tab, mapError("upstream_unreachable"), "The proxy could not start. Check that the server is running and reload.");
		}
	}

	private onFrameUrl(tab: Tab, u: string): void {
		if (!/^https?:/i.test(u)) return;
		if (tab.history.current !== u) tab.history.push(u);
		if (tab === this.active) this.syncToolbar();
	}

	private onFrameLoad(tab: Tab): void {
		if (!tab.loading && tab.view !== "page") return;
		if (!tab.iframe.getAttribute("src") && !tab.frame) return;
		let doc: Document | null = null;
		try { doc = tab.iframe.contentDocument; } catch { doc = null; }
		if (doc && doc.URL !== "about:blank") {
			// A JSON error from the server API arrives as a document in the frame.
			if (/json/i.test(doc.contentType)) {
				const code = parseErrorBody(doc.body?.innerText ?? doc.body?.textContent ?? "");
				if (code) return this.showError(tab, mapError(code));
			}
			if (doc.title) tab.title = doc.title;
			this.attachFrameKeys(doc);
			if (!doc.body || (doc.body.childElementCount === 0 && !doc.body.textContent?.trim() && !doc.head?.childElementCount)) {
				this.finishLoad(tab);
				return this.showBlocked(tab);
			}
		} else if (!doc && tab.history.current) {
			// Cannot inspect the frame at all: the browser replaced it with a blocked/error page.
			this.finishLoad(tab);
			return this.showBlocked(tab);
		}
		this.finishLoad(tab);
	}

	private attachFrameKeys(doc: Document): void {
		try { doc.addEventListener("keydown", (e) => this.onKey(e)); } catch { /* ignore */ }
	}

	private finishLoad(tab: Tab): void {
		tab.loading = false;
		clearTimeout(tab.loadTimer);
		this.updateTabEl(tab);
		if (tab === this.active) this.syncToolbar();
	}

	// ---------- views ----------
	private show(tab: Tab, view: View): void {
		tab.view = view;
		tab.banner?.remove();
		tab.banner = null;
		tab.overlay.replaceChildren();
		tab.overlay.hidden = view === "page";
		tab.iframe.hidden = view !== "page";
		if (view === "start") tab.overlay.append(this.renderStart(tab));
		else if (view === "settings") tab.overlay.append(this.renderSettings(tab));
		if (view !== "page") { tab.loading = false; clearTimeout(tab.loadTimer); }
		this.updateTabEl(tab);
	}

	private renderStart(tab: Tab): HTMLElement {
		const box = h("input", { class: "start-input", type: "text", spellcheck: "false", autocomplete: "off", placeholder: `Search ${SEARCH_ENGINES[this.settings.engine].label} or enter address`, "aria-label": "Search or enter address" });
		const form = h("form", { class: "start-form", onsubmit: (e: Event) => {
			e.preventDefault();
			const r = resolveInput(box.value, this.settings.engine);
			if (r.kind !== "empty") this.navigate(tab, r.url, true);
		} }, box, h("button", { class: "primary", type: "submit" }, "Go"));
		return h("div", { class: "start" }, wordmark("hero"), h("p", { class: "tagline" }, "A small web proxy. Search or enter an address."), form);
	}

	private showError(tab: Tab, info: ErrorInfo, detail?: string): void {
		this.finishLoad(tab);
		tab.error = info;
		tab.title = info.title;
		tab.banner?.remove();
		tab.banner = null;
		tab.view = "error";
		tab.iframe.hidden = true;
		tab.overlay.hidden = false;
		const url = tab.history.current;
		tab.overlay.replaceChildren(h("div", { class: "notice" },
			h("div", { class: "notice-icon", "aria-hidden": "true" }, "!"),
			h("h1", {}, info.title),
			h("p", {}, detail ?? info.message),
			url ? h("p", { class: "muted url" }, url) : null,
			h("div", { class: "actions" },
				info.canRetry ? h("button", { class: "primary", onclick: () => this.reload() }, "Try again") : null,
				h("button", { onclick: () => this.navigate(tab, INTERNAL_NEWTAB, true) }, "Go to start page"))));
		this.updateTabEl(tab);
		if (tab === this.active) this.syncToolbar();
	}

	private showBlocked(tab: Tab): void {
		const url = tab.history.current;
		if (!url || isInternal(url)) return;
		const banner = h("div", { class: "blocked-banner", role: "alert" },
			h("div", {}, h("strong", {}, "This site may block embedding. "), "Some sites refuse to load inside another page. ", "You can open it in its own tab instead."),
			h("button", { class: "primary", onclick: () => window.open(url, "_blank", "noopener,noreferrer") }, "Open in new tab"));
		tab.view = "blocked";
		tab.banner?.remove();
		tab.banner = banner;
		tab.pane.insertBefore(banner, tab.iframe);
	}

	private renderSettings(tab: Tab): HTMLElement {
		const s = this.settings;
		const theme = h("select", { id: "set-theme", onchange: (e: Event) => {
			s.theme = (e.target as HTMLSelectElement).value as Theme;
			applyTheme(s.theme); saveSettings(s);
		} }, ...(["dark", "light", "system"] as Theme[]).map((t) => h("option", { value: t, selected: s.theme === t }, t[0].toUpperCase() + t.slice(1))));
		const engine = h("select", { id: "set-engine", onchange: (e: Event) => {
			const v = (e.target as HTMLSelectElement).value;
			if (isSearchEngine(v)) { s.engine = v; saveSettings(s); }
		} }, ...Object.entries(SEARCH_ENGINES).map(([k, v]) => h("option", { value: k, selected: s.engine === k }, v.label)));
		const msg = h("p", { class: "muted", role: "status" });
		const clear = h("button", { class: "danger", onclick: async () => {
			await clearAllData();
			this.settings = loadSettings();
			applyTheme(this.settings.theme);
			msg.textContent = "Cleared cookies and the demo's saved state.";
			this.navigate(tab, INTERNAL_SETTINGS, false);
			const again = tab.overlay.querySelector("[role=status]");
			if (again) again.textContent = "Cleared cookies and the demo's saved state.";
		} }, "Clear data");
		return h("div", { class: "settings" },
			h("h1", {}, "Settings"),
			h("label", { class: "row", for: "set-theme" }, h("span", {}, "Theme"), theme),
			h("label", { class: "row", for: "set-engine" }, h("span", {}, "Default search engine"), engine),
			h("div", { class: "row" }, h("span", {}, "Clear cookies and saved demo state", h("small", { class: "muted block" }, "PrismLab does not store bookmarks or browsing history.")), clear),
			msg,
			h("p", { class: "disclaimer" }, DISCLAIMER));
	}

	// ---------- status + addons ----------
	private async refreshStatus(): Promise<void> {
		const r = await fetchStatus();
		this.statusEl.classList.toggle("ok", r.ready);
		this.statusEl.classList.toggle("off", !r.ready);
		this.statusEl.replaceChildren(h("span", { class: "dot" }), r.ready ? (r.version ? `Ready \u00b7 v${r.version}` : "Ready") : "Offline");
	}

	private async refreshAddons(): Promise<void> {
		this.addonUi = await fetchAddonUi();
		this.addonBar.replaceChildren();
		for (const b of this.addonUi.buttons) {
			this.addonBar.append(h("button", { class: "addon-btn", title: b.label, onclick: () => this.togglePanel(b) }, b.label));
		}
		this.addonBar.hidden = !this.addonUi.buttons.length;
		this.side.hidden = true;
	}

	private togglePanel(b: AddonUi["buttons"][number]): void {
		const p = panelFor(this.addonUi, b);
		const key = p ? `${p.addonId}:${p.id ?? ""}` : null;
		if (!p || this.openPanel === key) { this.openPanel = null; this.side.hidden = true; return; }
		this.openPanel = key;
		this.side.replaceChildren(
			h("div", { class: "side-head" }, h("strong", {}, p.title), h("button", { class: "icon-btn small", "aria-label": "Close panel", onclick: () => { this.openPanel = null; this.side.hidden = true; } }, icon("close"))),
			h("div", { class: "side-body" }, p.text));
		this.side.hidden = false;
	}
}
