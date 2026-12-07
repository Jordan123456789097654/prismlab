/**
 * The path prefix every proxied URL lives under. This is the single place the
 * TypeScript side names it; the Rust rewriter takes it as a config value
 * (see `rewriter/js` `PREFIX`) which must stay equal to this one.
 */
export declare const PREFIX = "/~/pl/";
