# Status

`GET /api/v1/status` reports whether the server is running, along with its version and limits.

## Request

```bash
curl http://localhost:8080/api/v1/status
```

No parameters.

## Response

```json
{
  "ok": true,
  "version": "1.0.0",
  "api_version": "v1",
  "uptime_seconds": 1834,
  "addons_loaded": 3,
  "addons_failed": 0,
  "limits": {
    "rate_limit_per_minute": 300,
    "max_connections_per_ip": 20,
    "max_response_bytes": 67108864,
    "timeout_seconds": 60
  },
  "log_level": "basic"
}
```

## Fields

| Field | Type | Description |
| --- | --- | --- |
| `ok` | boolean | `true` if the server is working. |
| `version` | string | PrismLab version. |
| `api_version` | string | API version in the path. |
| `uptime_seconds` | number | Seconds since the server started. |
| `addons_loaded` | number | Addons that loaded without errors. |
| `addons_failed` | number | Addons that failed to load. |
| `limits` | object | Current limits from the config. |
| `log_level` | string | Current logging level. |

## Using it for health checks

Railway and other platforms can call this endpoint to check that the server is up. Expect HTTP `200` and `"ok": true`. Anything else means the server is unhealthy.

## Status codes

| Code | Meaning |
| --- | --- |
| `200` | Server is running. |
| `503` | Server is starting or shutting down. |
