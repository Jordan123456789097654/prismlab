# Deploying on Railway

Railway runs PrismLab as a service and redeploys it whenever you push to the main branch.

## Before you start

- A Railway account.
- The PrismLab repository on GitHub.
- A plan on Railway that allows at least 1 GB of memory (the Docker build stage compiles Rust and needs more during the build; the running container is lighter).

## Steps

1. In Railway, choose **New project**, then **Deploy from GitHub repo**.
2. Select your PrismLab repository.
3. Open the service settings.
4. Under **Resources**, set memory to at least 1 GB.
5. Under **Deploy**, confirm Railway picked up the `railway.json` at the root; it sets the builder to Dockerfile automatically.
6. Under **Networking**, generate a public domain.
7. Deploy.

When the deploy finishes, open the generated domain. The demo should load. Check `/api/v1/status` for `"ok": true`.

## How Railway builds the image

The repository includes a `Dockerfile` and a `railway.json` that tells Railway to use it. The Dockerfile has two stages:

- **build** – installs Node 22, Rust (nightly pulled from `rust-toolchain.toml`), pnpm, and runs `./cv build` to compile the Rust rewriter to WASM and bundle all packages.
- **runtime** – copies only `server/`, `server.js`, `package.json`, `prismlab.config.txt`, `blocklist.txt`, `addons/`, `packages/demo/dist`, and `node_modules` into a clean Node 22 image.

You do not need to set a build command or start command in Railway; `railway.json` and the `Dockerfile` handle both.

## Environment variables

Railway sets `PORT` for you. `server/config.js` reads it, so you do not need to set the port in the config file.

You can override any config setting with a `PRISM_` environment variable. The variable name is `PRISM_` followed by the setting name in upper case.

| Variable | Example | Purpose |
| --- | --- | --- |
| `PRISM_LOG_LEVEL` | `basic` | Less logging on a public server. |
| `PRISM_RATE_LIMIT_PER_MINUTE` | `150` | Stricter limit. |
| `PRISM_PUBLIC_URL` | `https://prism.example.com` | Used in links. |
| `PRISM_BLOCK_PRIVATE_ADDRESSES` | `yes` | Block requests to localhost and RFC-1918 addresses. Recommended on a public server. |

See [Config file reference](../config.md#environment-variables) for the full list.

## Auto deploy

Railway redeploys on every push to `main`. To deploy only when you choose, turn off auto deploy in the service settings.

## Viewing logs

Open the service, choose **Deployments**, then the latest deployment, then **View logs**.

## Custom domain

1. Open **Networking** in the service.
2. Add your domain.
3. Create the DNS record Railway shows you.
4. Set `PRISM_PUBLIC_URL` to the new address.

## Common problems

| Problem | Fix |
| --- | --- |
| Build fails compiling Rust | The build stage installs Rust and nightly automatically. If it fails, check the build log for a network or disk error; re-deploying usually fixes transient failures. |
| Service stops with `SIGTERM` | Railway stopped the container, often after a redeploy. Check the logs for errors before that line. |
| `Loaded 0 addons` | The `addons/` folder is empty or was not committed. That is fine; the server starts without addons. |
| Site loads but API is empty | Check `api_enabled` in the config or the `PRISM_API_ENABLED` env var. |
| Demo shows "not built" | The build stage should have built the demo. Check the build log for failures in the `demo:build` task. |

See [Troubleshooting](../guides/troubleshooting.md) for more.
