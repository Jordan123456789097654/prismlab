# Building from source

This page covers building PrismLab, running its tests, and working on the code.

## Tools

| Tool | Version | Used for |
| --- | --- | --- |
| Node.js | 22+ | Servers, build tools, tests |
| pnpm | Latest | Package installation |
| Rust (stable) | Latest | The rewriter |
| wasm-bindgen | Via Cargo | Building the rewriter for the browser |

## Build commands

| Command | What it does |
| --- | --- |
| `./cv build` | Builds everything. |
| `./cv build wasm` | Builds only the rewriter. |
| `./cv dev` | Starts the dev server with rebuilds on change. |
| `./cv test` | Runs the test suites. |

On Windows, use `.\cv.ps1` in place of `./cv`.

## Rebuilding after changes

- After changing JavaScript in the demo or controller: `./cv dev` rebuilds on save.
- After changing Rust in the rewriter: run `./cv build wasm`, then restart the dev server.

## Running tests

```bash
./cv test
```

The tests cover the rewriter, the proxy logic, and the addon loader. Add a test for every bug you fix.

## Project structure

See [Project layout](project-layout.md) for the folders and packages.

## Code style

- Use the formatter that the repository is set up with (Prettier for JavaScript, `cargo fmt` for Rust).
- Keep functions small.
- Write comments that explain why, not what.

## Debugging

- Use the browser's developer tools to inspect the demo and the proxied page.
- For the server, run with `log_level = full` and read the log.
- For the rewriter, add a test case with the input HTML or JavaScript that fails.

## Common build problems

| Problem | Fix |
| --- | --- |
| `cargo: command not found` | Install Rust with rustup and open a new terminal. |
| `wasm-bindgen` version mismatch | Run `cargo install wasm-bindgen-cli` with the version the project uses. |
| `pnpm: command not found` | Install pnpm with `npm install -g pnpm`. |
| Build is slow the first time | Expected. Later builds are faster. |
