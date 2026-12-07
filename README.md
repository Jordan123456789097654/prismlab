<h1 align="center">PrismLab</h1>
<div align="center">
  <img src="logo.svg" height="90" alt="PrismLab" />
</div>

<div align="center">
  <a href="https://github.com/Jordan123456789097654/prismlab/issues"><img src="https://img.shields.io/github/issues/Jordan123456789097654/prismlab?style=flat&color=orange" alt="open issues" /></a>
  <a href="https://github.com/Jordan123456789097654/prismlab/stargazers"><img src="https://img.shields.io/github/stars/Jordan123456789097654/prismlab?style=flat&color=orange" alt="stars" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="license AGPL-3.0" /></a>
</div>

---

PrismLab is an open source, interception-based web proxy. It lets you load web content through your own server, sandbox it in the browser, and extend it with addons.

**Website:** [prismlab.onboardops.org](https://prismlab.onboardops.org) &nbsp;·&nbsp;
**Docs:** [prismlab.onboardops.org/docs](https://prismlab.onboardops.org/docs) &nbsp;·&nbsp;
**Changelog:** [prismlab.onboardops.org/changelog](https://prismlab.onboardops.org/changelog)

## What is PrismLab?

PrismLab sits between a browser and the open web. When a user enters a URL in the demo browser, PrismLab fetches that page on the server, rewrites its addresses so every subsequent request goes back through PrismLab, and delivers the result to the browser. The page runs inside a sandboxed frame on your domain and never reaches the user's browser directly.

The server is a Node.js process. Configuration lives in one plain-text file. Addons are single JavaScript files you drop in a folder without rebuilding.

## Features

- **Config file:** `prismlab.config.txt` uses `key = value` lines. Restart the server to pick up changes.
- **Addons:** drop a `.js` file into `addons/` and it loads on start. No rebuild needed.
- **JSON API:** `/api/v1` endpoints for proxying URLs, listing and toggling addons, reading config, and checking server health.
- **Rate and connection limits:** `rate_limit_per_minute` and `max_connections_per_ip`, both set in the config file.
- **Response size and timeout limits:** `max_response_mb` (default 64 MB) and `timeout_seconds` (default 60).
- **Blocklist:** a plain-text file of domains the proxy refuses to fetch.
- **Logging levels:** `full` (every URL), `basic` (no URLs), or `none`.
- **Railway deploy:** push to `main` and Railway redeploys automatically using the included `Dockerfile` and `railway.json`.
- **Docker deploy:** a multi-stage `Dockerfile` builds the Rust rewriter to WASM and copies only the runtime files into a clean Node 22 image.

## Status

| Feature | Status |
| --- | --- |
| Proxy server (HTTP, WebSockets, form POST) | Working |
| Config file (`prismlab.config.txt`) | Working |
| Addons system | Working |
| JSON API (`/api/v1`) | Working |
| Rate and connection limits | Working |
| Response size and timeout limits | Working |
| Blocklist | Working |
| Logging levels | Working |
| Railway deploy | Working |
| Docker deploy | Working |
| Browser demo (tabs, back/forward, keyboard shortcuts) | In progress |
| JavaScript rewriter (Rust/WASM) | In progress |

## Quick start

Requirements: Node.js 22+, pnpm, Rust (via rustup), Git.

```bash
git clone https://github.com/Jordan123456789097654/prismlab.git
cd prismlab
./cv build          # installs packages and builds the rewriter
node server.js      # start the production server on port 8080
```

On Windows use `.\cv.ps1 build` instead of `./cv build`.

The server listens on the port in `prismlab.config.txt` (default `8080`). Open `http://localhost:8080` in your browser and check `/api/v1/status` for `"ok": true`.

For step-by-step instructions, see [Getting started](docs/getting-started.md).

## Configuration

Settings live in `prismlab.config.txt` at the project root. The file uses `key = value` lines; lines starting with `#` are comments.

```text
port = 8080
rate_limit_per_minute = 300
max_connections_per_ip = 20
max_response_mb = 64
timeout_seconds = 60
blocklist = blocklist.txt
log_level = full
```

Every setting can also be set with a `PRISM_` environment variable (for example `PRISM_PORT`, `PRISM_LOG_LEVEL`). The bare `PORT` variable sets the port on Railway and similar platforms.

Full reference: [docs/config.md](docs/config.md) or [prismlab.onboardops.org/docs](https://prismlab.onboardops.org/docs).

## API

The JSON API is at `/api/v1`. No authentication key is needed; rate limits are the only protection.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/status` | Server health, version, and limits |
| `GET` | `/api/v1/config` | Current settings (no secrets) |
| `GET` | `/api/v1/addons` | List addons and their status |
| `POST` | `/api/v1/addons/:id/enable` | Enable an addon |
| `POST` | `/api/v1/addons/:id/disable` | Disable an addon |
| `GET` | `/api/v1/proxy` | Fetch a URL through PrismLab |

```bash
curl http://localhost:8080/api/v1/status
```

Full reference: [docs/api.md](docs/api.md) or [prismlab.onboardops.org/api](https://prismlab.onboardops.org/api).

## Addons

An addon is a single `.js` file in the `addons/` folder. It needs a comment header and a default export:

```js
/*
 * name: Hello
 * description: Logs a message when the server starts.
 * version: 1.0.0
 */
export default function (prism) {
  prism.log.info(`Hello from ${prism.addon.name}!`);
}
```

Drop the file in `addons/`, restart the server, and PrismLab loads it. A failing addon is skipped and logged; the others still load. Per-addon settings go in a matching section in `prismlab.config.txt`.

Addons can change URL rewriting, modify requests and responses, add buttons and panels to the demo, run code on the server, and add account or history features.

Full reference: [docs/addons.md](docs/addons.md) or [prismlab.onboardops.org/addons](https://prismlab.onboardops.org/addons).

## Deploy

### Railway

Push to `main` and Railway redeploys automatically. The repository includes a `Dockerfile` and `railway.json` that set the builder to Dockerfile. Railway sets `PORT` automatically.

See [docs/deploy/railway.md](docs/deploy/railway.md) for step-by-step instructions and environment variable overrides.

### Docker

```bash
docker build -t prismlab .
docker run -p 8080:8080 \
  -v $(pwd)/prismlab.config.txt:/app/prismlab.config.txt \
  prismlab
```

Pass `PRISM_` environment variables to override config settings at runtime.

### VPS

Build on the server with `git clone` and `./cv build`, then run `node server.js` or manage it with systemd. Put a reverse proxy (Caddy, nginx) in front for HTTPS.

See [docs/deploy/vps.md](docs/deploy/vps.md) for a full systemd unit and Caddy config.

## Development

### Requirements

| Tool | Version |
| --- | --- |
| Node.js | 22+ |
| pnpm | Latest |
| Rust (rustup) | Latest stable |

### Commands

```bash
./cv build          # install packages and build everything
./cv build wasm     # build only the Rust rewriter
./cv dev            # dev server with live rebuild at http://localhost:4141
```

On Windows: `.\cv.ps1 build`, `.\cv.ps1 dev`.

### Tests

```bash
node --test tests/server/config.test.js tests/server/proxy.test.js tests/server/limits.test.js tests/server/addons.test.js
```

## Contributing

Pull requests are welcome. Open an issue first for larger changes.

See [docs/contributing.md](docs/contributing.md) for the full process, commit message style, and docs build instructions.

Questions or bug reports: [prismlab.onboardops.org/contact](https://prismlab.onboardops.org/contact) or [open an issue](https://github.com/Jordan123456789097654/prismlab/issues).

## License

PrismLab is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0-only). See [LICENSE](LICENSE).

AGPL-3.0 requires that if you run a modified version of PrismLab that users reach over a network, you must offer them the source of that modified version. For attribution and derived-code notices required by the license, see [docs/credits.md](docs/credits.md).
