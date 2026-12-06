// server/log.js — structured logger for PrismLab.
// Levels (most → least verbose): full (debug+info+warn+error), basic (info+warn+error), none (error only).
// Errors always print regardless of level.
import process from "node:process";

const LEVEL_VALUE = { none: 0, basic: 1, full: 2 };

// ANSI escape codes used only when stdout is a TTY.
const COLOR = {
	debug: "\x1b[36m", // cyan
	info: "\x1b[32m", // green
	warn: "\x1b[33m", // yellow
	error: "\x1b[31m", // red
	reset: "\x1b[0m",
};

function stamp() {
	return new Date().toISOString();
}

function levelTag(level, useColor) {
	const label = level.toUpperCase().padEnd(5);
	return useColor ? `${COLOR[level]}${label}${COLOR.reset}` : label;
}

export function createLogger(levelName = "full") {
	const threshold = LEVEL_VALUE[levelName] ?? LEVEL_VALUE.full;
	// Detect TTY on the stream that actually receives the message.
	const stdoutTTY = Boolean(process.stdout.isTTY);
	const stderrTTY = Boolean(process.stderr.isTTY);

	function emit(level, minLevel, args) {
		// Errors always print; all other levels obey the threshold.
		if (level !== "error" && threshold < minLevel) return;
		const isError = level === "error";
		const useColor = isError ? stderrTTY : stdoutTTY;
		const line =
			stamp() +
			" " +
			levelTag(level, useColor) +
			" " +
			args
				.map((a) => (a !== null && typeof a === "object" ? JSON.stringify(a) : String(a)))
				.join(" ");
		if (isError) process.stderr.write(line + "\n");
		else process.stdout.write(line + "\n");
	}

	const logger = {
		debug: (...a) => emit("debug", 2, a),
		info: (...a) => emit("info", 1, a),
		warn: (...a) => emit("warn", 1, a),
		error: (...a) => emit("error", 0, a),

		/**
		 * Returns a child logger that prepends [prefix] to every message.
		 * Children can be nested: child("a").child("b") prefixes [a/b].
		 */
		child(prefix) {
			return {
				debug: (...a) => logger.debug(`[${prefix}]`, ...a),
				info: (...a) => logger.info(`[${prefix}]`, ...a),
				warn: (...a) => logger.warn(`[${prefix}]`, ...a),
				error: (...a) => logger.error(`[${prefix}]`, ...a),
				child: (p2) => logger.child(`${prefix}/${p2}`),
			};
		},
	};

	return logger;
}
