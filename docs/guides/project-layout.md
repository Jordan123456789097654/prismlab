# Project layout

This page explains what each folder and file in the project does. You only need to edit a few of them to use PrismLab.

## Top level

| Path | What it is | Do you edit it? |
| --- | --- | --- |
| `addons/` | Addon files. Every `.js` file here loads on start. | Yes, often |
| `prismlab.config.txt` | Your settings. Read on start. | Yes, often |
| `blocklist.txt` | Domains the proxy refuses to load. One per line. | Sometimes |
| `docs/` | This documentation, written in Markdown. | Yes, to improve it |
| `mkdocs.yml` | The documentation site settings. | Rarely |
| `packages/` | The source code, split into packages. | If you are changing the code |
| `server.js` | The production server entry point. | Rarely |
| `cv` and `cv.ps1` | Build and dev tool scripts (macOS, Linux, and Windows). | Rarely |
| `logo.svg` | The project logo. | Rarely |
| `PLAN.md` | Design decisions for the first release. | Rarely |

## Source packages

| Package | What it does |
| --- | --- |
| `core` | The rewriter and the proxy logic. |
| `controller` | Browser-side code that handles requests from the page. |
| `bootstrap` | Sets up the browser environment before the page runs. |
| `rpc` | Messages between the browser and the server. |
| `utils` | Small shared helpers. |
| `demo` | The browser demo: tabs, address bar, settings. |
| `runway` | Test runner support. |
| `create-proxy-app` | A template generator for new projects that use PrismLab. |

## Generated files

The build creates output folders. You can delete them and rebuild. Do not edit them by hand.

- `dist/` (built code)
- `target/` (Rust build output)
- `node_modules/` (installed packages)

## Where to make common changes

| Change | Where |
| --- | --- |
| Change a limit or the port | `prismlab.config.txt` |
| Block a domain | `blocklist.txt` |
| Add a feature | A new file in `addons/` |
| Change the demo look | `packages/demo/` |
| Change how URLs are rewritten | `packages/core/rewriter/` |
