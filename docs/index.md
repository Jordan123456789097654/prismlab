# PrismLab

PrismLab is an open source, interception-based web proxy. It loads web content through your own server, sandboxes it in the browser, and lets you extend it with addons, all configured with plain text files.

PrismLab was inspired by [Scramjet](https://github.com/MercuryWorkshop/scramjet) by Mercury Workshop; some components are adapted from it and are being rewritten. See [Credits](credits.md).

!!! note "These docs describe the v1 design"
    Some features described here are part of the first release plan and may not be in the code yet. Each page is updated as the feature ships. If a page and the code disagree, the code is the source of truth. Please open an issue.

## What you can do with PrismLab

- **Browse through the demo.** A browser window with tabs, back and forward, keyboard shortcuts, and a settings page.
- **Extend it with addons.** Drop a `.js` file into `addons/` and it loads on start. No rebuild.
- **Control it with one config file.** `prismlab.config.txt` uses plain `key = value` lines.
- **Automate it through an API.** Open JSON API under `/api/v1` for proxying URLs, managing addons, and checking status.
- **Protect it with limits.** Rate limits, connection limits, response size caps, timeouts, and a blocklist.
- **Deploy it anywhere Node runs.** Railway, a VPS, or your own machine. These docs are hosted on GitHub Pages.

## Where to start

| If you want to... | Read |
| --- | --- |
| Install and run it for the first time | [Installation](getting-started.md) |
| Change limits, ports, or logging | [Config file reference](config.md) |
| Add a feature by writing a small file | [Writing an addon](addons/writing.md) |
| Call PrismLab from another program | [API overview](api.md) |
| Put it on the internet | [Railway](deploy/railway.md) or [VPS](deploy/vps.md) |
| Understand how it works inside | [Architecture](guides/architecture.md) |
| Fix something that broke | [Troubleshooting](guides/troubleshooting.md) |

## Project status

PrismLab is in early development. The docs are kept in the same repository as the code, so changes to behavior and docs go in the same pull request.

## Getting help

- Check the [FAQ](guides/faq.md) and [Troubleshooting](guides/troubleshooting.md) pages first.
- Search existing issues on [GitHub](https://github.com/Jordan123456789097654/prismlab/issues).
- Open a new issue if you found a bug. Include your config (without secrets), the log output, and the steps to reproduce it.
