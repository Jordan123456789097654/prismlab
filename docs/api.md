# API overview

PrismLab has a JSON API under `/api/v1`. Other programs can use it to proxy URLs, manage addons, read the config, and check server health.

## Base URL

```text
http://localhost:8080/api/v1
```

Replace the host with your server's address. See [Config file reference](config.md) for the port.

## Authentication

The API is **open**. No key or sign-in is needed. Rate limits are the only protection, so set them to match your server. See [Limits and safety](guides/limits.md).

!!! warning
    Anyone who can reach the server can use the API. Put PrismLab behind a private network if you need it to be private.

## Format

- Requests with a body use JSON and `Content-Type: application/json`.
- Responses are JSON with `Content-Type: application/json; charset=utf-8`.
- Dates are ISO 8601 in UTC, such as `2026-12-06T15:10:04Z`.
- Sizes are in bytes unless the field name says otherwise.

## Endpoints

| Method | Path | Purpose | Page |
| --- | --- | --- | --- |
| `GET` | `/api/v1/status` | Server health, version, and limits | [Status](api/status.md) |
| `GET` | `/api/v1/config` | Current settings, without secrets | [Config](api/config.md) |
| `GET` | `/api/v1/addons` | List addons | [Addons](api/addons.md) |
| `POST` | `/api/v1/addons/:id/enable` | Turn an addon on | [Addons](api/addons.md) |
| `POST` | `/api/v1/addons/:id/disable` | Turn an addon off | [Addons](api/addons.md) |
| `GET` | `/api/v1/proxy` | Fetch a URL through PrismLab | [Proxy](api/proxy.md) |

## Quick test

```bash
curl http://localhost:8080/api/v1/status
```

Expected response (shortened):

```json
{
  "ok": true,
  "version": "1.0.0",
  "addons_loaded": 3
}
```

## Errors

Every error uses the same shape. See [Errors and limits](api/errors.md).

```json
{ "error": { "code": "rate_limited", "message": "Too many requests. Try again in 20 seconds." } }
```

## Versioning

The version is part of the path. A breaking change moves to `/api/v2`. Within `v1`, new fields may be added, but existing fields keep their meaning.

## Examples

See [API examples](api/examples.md) for `curl`, JavaScript, and Python.
