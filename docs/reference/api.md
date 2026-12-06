# API quick reference

All endpoints are under `/api/v1`. The API is open: no authentication keys. Rate limits apply to every request; see `rate_limit_per_minute` in [Config quick reference](config.md).

Responses are JSON. Error responses have the shape `{ "error": { "code": "...", "message": "..." } }`.

Rate limit headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`) appear on every response.

See [API overview](../api.md) for full details and examples.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/v1/status` | Server status, uptime, addon counts, and active limits. |
| `GET` | `/api/v1/config` | Current resolved config (secrets redacted). |
| `GET` | `/api/v1/addons` | List all addons with their load status and enabled state. |
| `GET` | `/api/v1/addons/ui` | Demo UI data registered by addons. |
| `POST` | `/api/v1/addons/:id/enable` | Enable an addon by its file name (without `.js`). |
| `POST` | `/api/v1/addons/:id/disable` | Disable an addon by its file name (without `.js`). |
| `GET` | `/api/v1/proxy?url=<url>` | Fetch a URL through the proxy and return the response. |

## GET /api/v1/status — response fields

| Field | Type | Description |
| --- | --- | --- |
| `ok` | boolean | Always `true` when the server is running. |
| `version` | string | Server package version. |
| `api_version` | string | API version string, e.g. `"v1"`. |
| `uptime_seconds` | number | Seconds since the server started. |
| `addons_loaded` | number | Number of addons that loaded successfully. |
| `addons_failed` | number | Number of addons that failed to load. |
| `limits.rate_limit_per_minute` | number | Active request rate limit per IP. |
| `limits.max_connections_per_ip` | number | Active connection cap per IP. |
| `limits.max_response_bytes` | number | Active response size cap in bytes. |
| `limits.timeout_seconds` | number | Active request timeout in seconds. |
| `log_level` | string | Active log level. |
| `port` | number | Port the server is listening on. |

## Error codes

| HTTP status | Code | Meaning |
| --- | --- | --- |
| 400 | `bad_request` | Missing or invalid query parameter. |
| 404 | `not_found` | No endpoint at that path, or no addon with that id. |
| 404 | `addon_disabled` | Addon route exists but the addon is disabled. |
| 405 | `method_not_allowed` | Wrong HTTP method for this endpoint. |
| 409 | `conflict` | Cannot enable or disable an addon that failed to load. |
| 429 | `rate_limited` | Rate limit exceeded. Check `Retry-After` header. |
| 500 | `internal_error` | Unexpected server error. |
| 500 | `addon_failed` | An addon threw an error handling the request. |
| 502 | `proxy_error` | The upstream request failed. |
