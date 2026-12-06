# Config quick reference

All settings read from `prismlab.config.txt`. Each can also be set by an environment variable named `PRISM_<KEY>` (uppercase). Priority order: `PRISM_<KEY>` env var → `PORT` env var (port only) → config file → built-in default.

See [Config file reference](../config.md) for format details and examples.

## All settings

| Key | Type | Default | Env var | Description |
| --- | --- | --- | --- | --- |
| `host` | text | `0.0.0.0` | `PRISM_HOST` | Network address the server listens on. Use `127.0.0.1` for local-only. |
| `port` | number (1–65535) | `8080` | `PRISM_PORT` | Port the server listens on. Also read from `PORT` (Railway). |
| `public_url` | text | (none) | `PRISM_PUBLIC_URL` | Public address users reach PrismLab at, e.g. `https://prism.example.com`. |
| `rate_limit_per_minute` | number (≥1) | `300` | `PRISM_RATE_LIMIT_PER_MINUTE` | Requests one IP may make per minute. |
| `max_connections_per_ip` | number (≥1) | `20` | `PRISM_MAX_CONNECTIONS_PER_IP` | Connections one IP may hold open at once. |
| `max_response_mb` | number (≥1) | `64` | `PRISM_MAX_RESPONSE_MB` | Largest response (in MB) the proxy passes through. |
| `timeout_seconds` | number (≥1) | `60` | `PRISM_TIMEOUT_SECONDS` | Seconds before a proxied request is cancelled. |
| `blocklist` | text | `blocklist.txt` | `PRISM_BLOCKLIST` | Path to the blocklist file. Set to `none` to disable. |
| `block_private_addresses` | yes/no | `no` | `PRISM_BLOCK_PRIVATE_ADDRESSES` | Refuse requests that resolve to private/loopback addresses. Enable before exposing publicly. |
| `log_level` | `full`\|`basic`\|`none` | `full` | `PRISM_LOG_LEVEL` | Logging verbosity. `full` logs each request URL; `basic` logs method and status; `none` suppresses all. |
| `demo_enabled` | yes/no | `yes` | `PRISM_DEMO_ENABLED` | Serve the browser demo at `/`. Set to `no` for API-only servers. |
| `demo_default_search` | `duckduckgo`\|`google`\|`bing` | `duckduckgo` | `PRISM_DEMO_DEFAULT_SEARCH` | Search engine used when the address bar receives plain text. |
| `demo_theme` | `dark`\|`light`\|`system` | `dark` | `PRISM_DEMO_THEME` | Starting theme for the demo UI. |
| `api_enabled` | yes/no | `yes` | `PRISM_API_ENABLED` | Serve the JSON API under `/api/v1`. |
| `addons_dir` | text | `addons` | `PRISM_ADDONS_DIR` | Folder scanned for addon `.js` files. |
| `addon_order` | text | (alphabetical) | `PRISM_ADDON_ORDER` | Comma-separated list of addon names (without `.js`) to control load order. |

## Yes/no values

`yes`, `true`, and `on` all mean yes. `no`, `false`, and `off` all mean no. Any other value stops the server at startup with an error.
