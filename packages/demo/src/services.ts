// Status indicator and addon UI. Both fail silently-safe: addon UI renders nothing on any failure.

export type StatusResult = { ready: true; version: string } | { ready: false };

export async function fetchStatus(): Promise<StatusResult> {
	try {
		const res = await fetch("/api/v1/status", { cache: "no-store" });
		if (!res.ok) return { ready: false };
		const data = await res.json();
		return { ready: true, version: String(data?.version ?? "") };
	} catch {
		return { ready: false };
	}
}

export type AddonButton = { addonId: string; id?: string; label: string; panel?: string };
export type AddonPanel = { addonId: string; id?: string; title: string; text: string };
export type AddonUi = { buttons: AddonButton[]; panels: AddonPanel[] };

const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Returns empty UI on any failure (network, non-200, bad JSON). */
export async function fetchAddonUi(): Promise<AddonUi> {
	const empty: AddonUi = { buttons: [], panels: [] };
	try {
		const res = await fetch("/api/v1/addons/ui", { cache: "no-store" });
		if (!res.ok) return empty;
		const d = await res.json();
		const buttons = (Array.isArray(d?.buttons) ? d.buttons : []).map((b: any) => ({
			addonId: str(b?.addonId),
			id: str(b?.id) || undefined,
			label: str(b?.label) || str(b?.title) || str(b?.text) || str(b?.id) || str(b?.addonId),
			panel: str(b?.panel) || str(b?.panelId) || undefined,
		}));
		const panels = (Array.isArray(d?.panels) ? d.panels : []).map((p: any) => ({
			addonId: str(p?.addonId),
			id: str(p?.id) || undefined,
			title: str(p?.title) || str(p?.label) || str(p?.id) || str(p?.addonId),
			text: str(p?.text) || str(p?.content) || str(p?.description),
		}));
		return { buttons, panels };
	} catch {
		return empty;
	}
}

/** Find the panel a button opens: explicit panel id, else same id, else same addon. */
export function panelFor(ui: AddonUi, b: AddonButton): AddonPanel | undefined {
	return (
		(b.panel && ui.panels.find((p) => p.id === b.panel && p.addonId === b.addonId)) ||
		(b.id && ui.panels.find((p) => p.id === b.id && p.addonId === b.addonId)) ||
		ui.panels.find((p) => p.addonId === b.addonId)
	);
}
