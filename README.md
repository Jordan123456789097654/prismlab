<div align="center">

<img src="assets/banner.svg" alt="PrismLab: open source web proxy, addons, and API" width="100%" />

<br />

**An open source web proxy you run yourself. Extend it with addons. Control it with one text file and a JSON API.**

[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0-8ab4f8?style=for-the-badge)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/Jordan123456789097654/prismlab/ci.yml?branch=main&style=for-the-badge&label=CI&color=c58af9)](https://github.com/Jordan123456789097654/prismlab/actions)
[![Docs](https://img.shields.io/badge/docs-read-8ab4f8?style=for-the-badge)](https://Jordan123456789097654.github.io/prismlab/)
[![Stars](https://img.shields.io/github/stars/Jordan123456789097654/prismlab?style=for-the-badge&color=c58af9)](https://github.com/Jordan123456789097654/prismlab/stargazers)

[**Documentation**](https://Jordan123456789097654.github.io/prismlab/) · [**Quick start**](#quick-start) · [**Addons**](#addons) · [**API**](#api) · [**Report a bug**](https://github.com/Jordan123456789097654/prismlab/issues)

</div>

---

## Why PrismLab

<table>
<tr>
<td width="33%" valign="top">

### 🧩 Addons that just work

Drop a single `.js` file into `addons/`, restart, and it runs. No rebuild, no plugin manager, no config wiring.

</td>
<td width="33%" valign="top">

### ⚙️ One readable config

`prismlab.config.txt` uses plain `key = value` lines with comments. Every setting is checked at startup, and errors point to the exact line.

</td>
<td width="33%" valign="top">

### 🔌 Open JSON API

`/api/v1` with consistent JSON errors and specific error codes. Proxy URLs, manage addons, and read status from any program.

</td>
</tr>
<tr>
<td valign="top">

### 🛡️ Limits built in

Per-IP rate limits, connection caps, response size caps, request timeouts, and a domain blocklist. All set in one file.

</td>
<td valign="top">

### 🔍 Clear logs

Timestamped, color-coded logs with a prefix for every addon. Choose `full`, `basic`, or `none`.

</td>
<td valign="top">

### 🚀 Deploy anywhere

Docker image, Railway config, and a VPS guide. Health check on `/api/v1/status`. Redeploys on push.

</td>
</tr>
</table>

## Status

| Part | Status |
| --- | :---: |
| Config file (`prismlab.config.txt`) | ✅ Working |
| Addon loader (`addons/`) | ✅ Working |
| JSON API (`/api/v1`) | ✅ Working |
| Rate, connection, and size limits | ✅ Working |
| Domain blocklist | ✅ Working |
| Logging (levels, colors, addon prefixes) | ✅ Working |
| Docker and Railway deploy files | ✅ Written, Docker build not yet run |
| Browser demo (tabs, address bar, settings) | 🚧 In progress |
| Rewriter (Rust / WebAssembly) | 🚧 Being rewritten |
| Service worker and controller | 🚧 Being rewritten |

## Architecture

```mermaid
flowchart LR
    Browser["Browser demo<br/>tabs · address bar"] -->|WebSocket /wisp/| Wisp["Wisp transport"]
    Client["Your program"] -->|HTTP /api/v1| Server
    Wisp --> Server["PrismLab server<br/>server.js"]
    Server --> Limits["Limits<br/>rate · connections · size"]
    Server --> Block["Blocklist<br/>blocklist.txt"]
    Server --> Addons["Addon host<br/>addons/*.js"]
    Addons --> Hooks["Hooks<br/>request · response · routes"]
    Server --> Site["Website"]
    Site --> Server
```

## Quick start

You need **Node.js 22+**, **pnpm**, and **Rust** (for the rewriter).

```bash
git clone https://github.com/Jordan123456789097654/prismlab.git
cd prismlab
pnpm install
node server.js
```

Then open:

| URL | What it shows |
| --- | --- |
| `http://localhost:8080/api/v1/status` | Health, version, limits, addon counts |
| `http://localhost:8080/api/v1/addons` | Every addon and whether it loaded |

> The browser demo is still being built. Until it lands, the API and addons are fully usable.

## Configuration

Everything lives in `prismlab.config.txt`. Restart the server after you change it.

```text
# prismlab.config.txt
port = 8080
rate_limit_per_minute = 300
max_connections_per_ip = 20
max_response_mb = 64
timeout_seconds = 60
blocklist = blocklist.txt
log_level = full

[dark-demo]
default_theme = dark
```

Environment variables override the file: `PRISM_PORT`, `PRISM_LOG_LEVEL`, and so on. Railway's `PORT` is read automatically.

📖 [Every setting, explained](https://Jordan123456789097654.github.io/prismlab/config/)

## Addons

An addon is one file. Put it in `addons/`, restart, and it loads in alphabetical order.

```js
/*
 * name: Hello
 * description: Adds a response header and logs a message.
 * version: 1.0.0
 */
export default function (prism) {
  prism.request.onResponse((res) => {
    res.headers["x-hello"] = "world";
  });
  prism.log.info("Hello addon ready");
}
```

Addons can:

- 🔁 change how requests and responses are handled
- 🛑 block requests before they reach a site
- 🧭 add their own API routes under `/addons/<id>/`
- 🎛️ add buttons and panels to the browser demo (once the demo ships)
- 👤 hook into sign-in and history events

A broken addon is skipped and logged. The others still load.

📖 [Writing an addon](https://Jordan123456789097654.github.io/prismlab/addons/writing/)

## API

Base path `/api/v1`. Open, with no keys. Every error has the same shape.

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/status` | Health, version, limits |
| `GET` | `/config` | Current settings (secrets hidden) |
| `GET` | `/addons` | List addons and their status |
| `POST` | `/addons/:id/enable` | Turn an addon on |
| `POST` | `/addons/:id/disable` | Turn an addon off |
| `GET` | `/proxy?url=…` | Fetch a page through PrismLab |

```bash
curl "http://localhost:8080/api/v1/proxy?url=https%3A%2F%2Fexample.com"
```

Errors look like this:

```json
{ "error": { "code": "blocked", "message": "This site is on the blocklist." } }
```

📖 [Full API reference and error codes](https://Jordan123456789097654.github.io/prismlab/api/)

## Deploy

| Platform | Guide |
| --- | --- |
| Railway (redeploys on every push to `main`) | [Railway guide](https://Jordan123456789097654.github.io/prismlab/deploy/railway/) |
| Your own server or Docker | [VPS and Docker guide](https://Jordan123456789097654.github.io/prismlab/deploy/vps/) |

## Contributing

Issues and pull requests are welcome. For larger changes, open an issue first so we can agree on the approach. See the [contributing guide](https://Jordan123456789097654.github.io/prismlab/contributing/).

## Credits

PrismLab was inspired by [Scramjet](https://github.com/MercuryWorkshop/scramjet) by Mercury Workshop. Some components are adapted from it and are being rewritten. The files that contain adapted code are listed in [Credits and derived code](docs/credits.md).

## License

PrismLab is licensed under the **GNU Affero General Public License v3.0** (AGPL-3.0-only). If you run a modified version that people use over a network, you must offer them its source. See [LICENSE](LICENSE).
