// Per-tab history stack. Pure; each tab owns one instance.

export class HistoryStack {
	private entries: string[] = [];
	private index = -1;

	get current(): string | null {
		return this.index >= 0 ? this.entries[this.index] : null;
	}
	get length(): number {
		return this.entries.length;
	}
	get canBack(): boolean {
		return this.index > 0;
	}
	get canForward(): boolean {
		return this.index >= 0 && this.index < this.entries.length - 1;
	}

	/** Navigate to a new entry. Drops forward entries. Returns false if it equals the current entry. */
	push(url: string): boolean {
		if (url === this.current) return false;
		this.entries = this.entries.slice(0, this.index + 1);
		this.entries.push(url);
		this.index = this.entries.length - 1;
		return true;
	}

	/** Replace the current entry (redirects, in-page URL updates). */
	replace(url: string): void {
		if (this.index < 0) this.push(url);
		else this.entries[this.index] = url;
	}

	back(): string | null {
		if (!this.canBack) return null;
		this.index--;
		return this.entries[this.index];
	}

	forward(): string | null {
		if (!this.canForward) return null;
		this.index++;
		return this.entries[this.index];
	}
}
