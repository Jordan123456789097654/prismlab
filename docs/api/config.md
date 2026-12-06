# Config

`GET /api/v1/config` returns the current settings, so tools can see how the server is set up.

## Request

```bash
curl http://localhost:8080/api/v1/config
```

## Response

```json
{
  "port": 8080,
  "host": "127.0.0.1",
  "public_url": "http://localhost:8080",
  "rate_limit_per_minute": 300,
  "max_connections_per_ip": 20,
  "max_response_mb": 64,
  "timeout_seconds": 60,
  "blocklist": "blocklist.txt",
  "log_level": "basic",
  "demo_enabled": true,
  "api_enabled": true,
  "addons_dir": "addons"
}
```

## What is hidden

Secrets are never returned. Any setting whose name contains `key`, `secret`, `password`, or `token` is replaced with `"***"`. The blocklist contents are not returned, only its file name.

## Read only

This endpoint only reads. To change a setting, edit `prismlab.config.txt` and restart the server. There is no endpoint that changes the config, by design, so a remote caller cannot change limits.

## Status codes

| Code | Meaning |
| --- | --- |
| `200` | Success. |
| `429` | Rate limit reached. See [Errors](errors.md). |
