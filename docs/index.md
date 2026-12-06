---
template: home.html
hide:
  - navigation
  - toc
---

# PrismLab

PrismLab is an open source, interception-based web proxy that loads web content through your own server, sandboxes it in the browser, and lets you extend it with addons — all configured with a single plain-text file.

!!! note "Early development"
    PrismLab is in active early development. Each page is updated as a feature ships. If a page and the code disagree, the code is the source of truth. The browser demo and the rewriter are still being rewritten.

## What you can do

- **Extend with addons.** Drop a `.js` file into the `addons/` folder and it loads on start. No rebuild required.
- **Configure with one file.** `prismlab.config.txt` uses plain `key = value` lines. Every setting has a sensible default.
- **Control through an API.** A JSON API under `/api/v1` lets you proxy URLs, manage addons, and check server status from any HTTP client.
- **Protect with limits.** Rate limits, connection caps, response size limits, timeouts, and a blocklist file are all built in.
- **Deploy anywhere Node runs.** Railway, a VPS, or your own machine. These docs are hosted on GitHub Pages.

## Pick your path

| I want to... | Go to |
| --- | --- |
| Install and run it for the first time | [Installation](getting-started.md) |
| Change ports, limits, or logging | [Config file reference](config.md) |
| Add a feature without changing the server | [Writing an addon](addons/writing.md) |
| Call PrismLab from another program | [API overview](api.md) |
| Put it on the internet | [Railway](deploy/railway.md) or [VPS](deploy/vps.md) |
| Understand how it works inside | [Architecture](guides/architecture.md) |
| Fix something that broke | [Troubleshooting](guides/troubleshooting.md) |
| Look up a config key fast | [Config quick reference](reference/config.md) |
| Look up an API endpoint fast | [API quick reference](reference/api.md) |

## Project status

| Feature | Status |
| --- | --- |
| Config file parsing and validation | Working |
| JSON API (`/api/v1`) | Working |
| Addon loader | Working |
| Blocklist | Working |
| Rate limiting and connection limits | Working |
| Railway and Docker deployment | Working |
| Browser demo | In progress (being rewritten) |
| JavaScript rewriter | In progress (being rewritten) |

## Architecture overview

PrismLab has three main parts:

- **Server** (`server/`). A Node.js HTTP server that reads the config file, loads addons, runs the blocklist, enforces rate limits, and handles all requests including the `/api/v1` API.
- **Addons** (`addons/`). Plain JavaScript files loaded at startup. Each addon receives a `prism` object with hooks for requests, responses, and addon-registered API routes.
- **Client** (browser-side, `packages/`). Service worker and JavaScript rewriter that intercept and rewrite page content inside the browser. Currently being rewritten.

The config file is read once at startup. Restart the server after changing it.

## Getting help

- Check the [FAQ](guides/faq.md) and [Troubleshooting](guides/troubleshooting.md) pages first.
- Search existing issues on [GitHub](https://github.com/Jordan123456789097654/prismlab/issues).
- Open a new issue if you found a bug. Include your config (without secrets), the log output, and the steps to reproduce it.
