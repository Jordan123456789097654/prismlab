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

PrismLab was inspired by [Scramjet](https://github.com/MercuryWorkshop/scramjet) by Mercury Workshop; some components are adapted from it and are being rewritten. See [Credits](#credits).

## Features

- **Browser demo:** a full browser window with tabs, back and forward, keyboard shortcuts, and a settings page.
- **Addons:** drop a `.js` file into the `addons/` folder and it loads on start. No rebuild needed.
- **Config file:** one `prismlab.config.txt` file, written in plain `key = value` lines.
- **Open API:** `/api/v1` with JSON responses, for proxying URLs, managing addons, and checking server status.
- **Rate limits, size limits, and a blocklist:** set in the config file.

## Documentation

- [Getting started](docs/getting-started.md)
- [Configuration](docs/config.md)
- [Writing addons](docs/addons.md)
- [API reference](docs/api.md)

## Development

### Dependencies

- Recent versions of `node.js` (22 or newer) and `pnpm`
- `rustup`, for the Rust tools used by the rewriter
- `wasm-bindgen`

### Building

- Clone the repository with `git clone https://github.com/Jordan123456789097654/prismlab.git`
- Build all packages with `./cv build` (`.\cv.ps1 build` on Windows). This installs the dependencies, offers to install the Rust tools through Cargo, and rebuilds only what has changed.
- `./cv build wasm` builds just the rewriter.

### Running PrismLab locally

Run the development server from the repository root:

```bash
./cv dev
```

The demo page runs at <http://localhost:4141> and rebuilds when a file changes, except the rewriter.

## Deploying

PrismLab is set up to deploy to Railway. Each push to `main` redeploys. See [Getting started](docs/getting-started.md#deploying-to-railway).

## Contributing

Pull requests are welcome. Please open an issue first for larger changes.

## Credits

PrismLab was inspired by Scramjet by [Mercury Workshop](https://github.com/MercuryWorkshop); some components are adapted from it and are being rewritten. PrismLab is licensed under AGPL-3.0 because the adapted code is covered by Scramjet's AGPL-3.0. See [Credits and derived code](docs/credits.md).

## License

PrismLab is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0-only). See [LICENSE](LICENSE).
