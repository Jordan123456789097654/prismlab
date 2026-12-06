/**
 * Every name PrismLab uses to talk to itself, defined exactly once.
 * Import these; never repeat the string literals.
 */

/** Global the service worker bundle exposes (bootstrap checks it). */
export const CONTROLLER_GLOBAL = "$prismlabController";

/** IndexedDB database holding controller state (cookies, tab registry). */
export const CONTROLLER_DB_NAME = "__prismlab_controller";

/** BroadcastChannel used to tell other tabs the persisted cookies changed. */
export const CONTROLLER_CHANNEL_NAME = "__prismlab_controller_channel";

export const STATE_STORE_NAME = "state";
export const COOKIE_STATE_KEY = "cookies";
export const SW_STATE_KEY = "sw";
