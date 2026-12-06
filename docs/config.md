# Config file reference

PrismLab reads its settings from `prismlab.config.txt` in the project root. The file is read once when the server starts, so restart the server after you change it.

## Format

- One setting per line, written as `key = value`.
- Spaces around `=` are optional.
- Lines starting with `#` are comments and are ignored.
- Blank lines are ignored.
- Values are plain text. Do not wrap them in quotes.
- Addon settings go in their own section, written as `[addon-name]`.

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

## Every setting

### Server

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `port` | number | `8080` | The port the server listens on. |
| `host` | text | `0.0.0.0` | The network address to listen on. Use `127.0.0.1` to allow only this computer. |
| `public_url` | text | (none) | The address users reach PrismLab at, such as `https://prism.example.com`. Used for links in responses. |

### Limits

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `rate_limit_per_minute` | number | `300` | Requests one IP address may make in one minute. |
| `max_connections_per_ip` | number | `20` | Connections one IP address may hold open at once. |
| `max_response_mb` | number | `64` | Largest response, in megabytes, the proxy passes through. |
| `timeout_seconds` | number | `60` | How long one request may take before it is stopped. |

### Blocklist and private addresses

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `blocklist` | text | `blocklist.txt` | Path to the blocklist file. Set to `none` to turn the blocklist off. See [Blocklist](guides/blocklist.md). |
| `block_private_addresses` | yes/no | `no` | Refuse proxy requests whose hostname resolves to a private or loopback address (such as `localhost`, `10.x.x.x`, `192.168.x.x`, or cloud metadata addresses). Enable this before exposing PrismLab on the internet. See [Security](guides/security.md). |

### Logging

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `log_level` | text | `full` | `full`, `basic`, or `none`. See [Logging](guides/logging.md). |

### Demo

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `demo_enabled` | yes/no | `yes` | Serve the browser demo at `/`. Set to `no` for API-only servers. |
| `demo_default_search` | text | `duckduckgo` | Search engine used when the address bar gets plain words. Allowed: `duckduckgo`, `google`, `bing`. |
| `demo_theme` | text | `dark` | Starting theme: `dark`, `light`, or `system`. |

### API

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `api_enabled` | yes/no | `yes` | Serve the API under `/api/v1`. |

### Addons

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `addons_dir` | text | `addons` | Folder that holds addon files. |
| `addon_order` | text | (alphabetical) | Optional comma-separated order of addon names (without `.js`). Leave out for alphabetical. |

## Yes and no values

Settings that take yes or no accept `yes`, `no`, `true`, `false`, `on`, and `off`. Any other value is an error at startup.

## Addon sections

Each addon can have its own section. The section name is the addon's file name without `.js`.

```text
[dark-demo]
default_theme = dark
show_button = yes
```

The addon reads these values through `prism.settings`. See [Addon settings](addons/settings.md).

## Environment variables

Values in the config file can be overridden by environment variables. The name is the key in upper case with a `PRISM_` prefix. For example, `PRISM_PORT`, `PRISM_RATE_LIMIT_PER_MINUTE`, `PRISM_LOG_LEVEL`, `PRISM_BLOCK_PRIVATE_ADDRESSES`. Every key in the table above has a matching `PRISM_` variable.

**Priority order** (highest wins): `PRISM_<KEY>` environment variable → `PORT` environment variable (port only) → config file → built-in default.

The bare `PORT` environment variable (without the `PRISM_` prefix) sets the port number. Railway and similar platforms set it automatically. It wins over the config file, but `PRISM_PORT` wins over `PORT`. See [Railway](deploy/railway.md).

## Validation

At startup PrismLab checks every value. If a value is wrong, the server stops and prints the line and the problem:

```text
Config error on line 4: rate_limit_per_minute must be a whole number, got "lots"
```

## A complete example

```text
# prismlab.config.txt for a small personal server

host = 127.0.0.1
port = 8080
public_url = http://localhost:8080

rate_limit_per_minute = 300
max_connections_per_ip = 20
max_response_mb = 64
timeout_seconds = 60

blocklist = blocklist.txt
log_level = basic

demo_enabled = yes
demo_default_search = duckduckgo
demo_theme = dark

api_enabled = yes
addons_dir = addons
```
