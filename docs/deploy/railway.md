# Deploying on Railway

Railway runs PrismLab as a service and redeploys it whenever you push to the main branch.

## Before you start

- A Railway account.
- The PrismLab repository on GitHub.
- A plan on Railway that allows at least 1 GB of memory.

## Steps

1. In Railway, choose **New project**, then **Deploy from GitHub repo**.
2. Select your PrismLab repository.
3. Open the service settings.
4. Under **Resources**, set memory to 1 GB.
5. Under **Deploy**, confirm the start command is `node server.js` and the build command is `./cv build`.
6. Under **Networking**, generate a public domain.
7. Deploy.

When the deploy finishes, open the generated domain. The demo should load. Check `/api/v1/status` for `"ok": true`.

## Environment variables

Railway sets `PORT` for you. PrismLab reads it, so you do not need to set the port in the config.

You can override other settings with environment variables. See [Config file reference](../config.md#environment-variables).

| Variable | Example | Purpose |
| --- | --- | --- |
| `PRISM_LOG_LEVEL` | `basic` | Less logging on a public server. |
| `PRISM_RATE_LIMIT_PER_MINUTE` | `150` | Stricter limit. |
| `PRISM_PUBLIC_URL` | `https://prism.example.com` | Used in links. |

## Auto deploy

Railway redeploys on every push to `main`. To deploy only when you choose, turn off auto deploy in the service settings.

## Viewing logs

Open the service, choose **Deployments**, then the latest deployment, then **View logs**.

## Custom domain

1. Open **Networking** in the service.
2. Add your domain.
3. Create the DNS record Railway shows you.
4. Set `public_url` in the config (or `PRISM_PUBLIC_URL`) to the new address.

## Common problems

| Problem | Fix |
| --- | --- |
| Build fails on Rust | Make sure the build command installs Rust. The `./cv build` step handles it, but check the build log. |
| Service stops with `SIGTERM` | Railway stopped the container, often after a redeploy. Check the logs for errors before that. |
| `Loaded 0 addons` | The `addons/` folder is empty or was not committed. |
| Site loads but API is empty | Check `api_enabled` in the config. |

See [Troubleshooting](../guides/troubleshooting.md) for more.
