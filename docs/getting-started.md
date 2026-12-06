# Installation

This page walks you through installing PrismLab on your own computer and running it for the first time.

## What you need

| Requirement | Version | Why |
| --- | --- | --- |
| Node.js | 22 or newer | Runs the server and the build tools |
| pnpm | Latest | Installs the JavaScript packages |
| Rust (rustup) | Latest stable | Builds the rewriter, the part that changes page addresses |
| Git | Any recent version | Downloads the code |

### Installing the requirements

**Node.js.** Download version 22 from [nodejs.org](https://nodejs.org), or use a version manager such as `nvm`:

```bash
nvm install 22
nvm use 22
node --version
```

**pnpm.** Install it through npm:

```bash
npm install -g pnpm
pnpm --version
```

**Rust.** Install `rustup` from [rustup.rs](https://rustup.rs). On Windows, download and run `rustup-init.exe`, then open a new terminal.

```bash
rustup --version
cargo --version
```

## Get the code

```bash
git clone https://github.com/Jordan123456789097654/prismlab.git
cd prismlab
```

## Build everything

From the project root, run the build tool:

```bash
./cv build
```

On Windows, use:

```powershell
.\cv.ps1 build
```

The build tool does four things:

1. Installs the JavaScript dependencies with pnpm.
2. Offers to install the Rust tools through Cargo, if they are missing.
3. Builds the rewriter and the browser-side code.
4. Builds the demo page.

Later builds only rebuild what changed. To build only the rewriter, run `./cv build wasm`.

## Run the development server

```bash
./cv dev
```

Open <http://localhost:4141> in your browser. The demo page rebuilds when you change a file, except the rewriter. To pick up rewriter changes, stop the server and build again.

## Run the production server

The production server reads your config file and loads addons from the `addons/` folder:

```bash
node server.js
```

By default it listens on the port set in [`prismlab.config.txt`](config.md). Open `http://localhost:8080`.

## Check that it works

1. Open the demo page.
2. Type a website address, such as `example.com`, into the address bar.
3. Press Enter. The page should load inside the browser window.
4. Open the status page at `http://localhost:8080/api/v1/status`. You should see `"ok": true`.

If something fails, read [Troubleshooting](guides/troubleshooting.md).

## Next steps

- [Your first run](guides/first-run.md) explains the demo and the server step by step.
- [Project layout](guides/project-layout.md) explains which folders do what.
- [Configuration](config.md) lists every setting.
- [Writing an addon](addons/writing.md) shows how to add a feature.
- [Railway](deploy/railway.md) and [VPS](deploy/vps.md) cover putting PrismLab online.
