# Errors and limits

All API errors use one shape, so programs can handle them the same way.

## Error shape

```json
{
  "error": {
    "code": "rate_limited",
    "message": "Too many requests. Try again in 20 seconds."
  }
}
```

| Field | Description |
| --- | --- |
| `code` | Short, stable name you can check in code. |
| `message` | Human-readable text. May change between versions. |

## Error codes

| HTTP status | `code` | Meaning |
| --- | --- | --- |
| 400 | `missing_url` | The `url` query parameter was not supplied. |
| 400 | `invalid_url` | The value of `url` is not a valid web address. |
| 400 | `unsupported_protocol` | Only `http` and `https` URLs are allowed; a different scheme was given (or found in a redirect). |
| 403 | `blocked` | The address is on the blocklist, or an addon refused the request. |
| 403 | `private_address` | The hostname resolves to a private or loopback address and `block_private_addresses` is enabled. |
| 404 | `not_found` | The path or addon does not exist. |
| 404 | `addon_disabled` | The route belongs to an addon that has been disabled. |
| 405 | `method_not_allowed` | The HTTP method is not accepted for this endpoint. The `Allow` response header lists the accepted method(s). |
| 409 | `conflict` | The change cannot be made right now (for example, trying to enable an addon that failed to load). |
| 413 | `payload_too_large` | The upstream response body exceeds `max_response_mb`. |
| 429 | `too_many_connections` | The IP has too many concurrent open connections (`max_connections_per_ip`). |
| 429 | `rate_limited` | Too many requests in one minute (`rate_limit_per_minute`). |
| 500 | `addon_failed` | An addon threw an error while handling the request. Check the server log. |
| 500 | `config_invalid` | A configuration value is missing or out of range. This is a server-startup or config-reload error. |
| 500 | `internal_error` | An unexpected error occurred on the server. Check the log. |
| 502 | `upstream_unreachable` | The target website could not be reached (DNS failure, connection refused, etc.). |
| 508 | `too_many_redirects` | The site redirected more than 10 times. |
| 504 | `upstream_timeout` | The request took longer than `timeout_seconds`. |

## Rate limit headers

Every response includes these headers:

| Header | Meaning |
| --- | --- |
| `x-ratelimit-limit` | Requests allowed per minute. |
| `x-ratelimit-remaining` | Requests left in this minute. |
| `x-ratelimit-reset` | Seconds until the count resets. |

When you get `429 rate_limited`, wait the number of seconds in `Retry-After` before trying again.
When you get `429 too_many_connections`, the same `Retry-After: 5` applies; try again after a brief pause.

## Handling errors in code

```javascript
const res = await fetch(url);
if (!res.ok) {
  const body = await res.json().catch(() => ({}));
  const retry = Number(res.headers.get("retry-after") || 0);
  throw new Error(`${body.error?.code ?? res.status}: ${body.error?.message ?? "request failed"} (retry in ${retry}s)`);
}
```

## Limits summary

| Limit | Default | Config key |
| --- | --- | --- |
| Requests per IP per minute | 300 | `rate_limit_per_minute` |
| Connections per IP | 20 | `max_connections_per_ip` |
| Response size | 64 MB | `max_response_mb` |
| Request time | 60 s | `timeout_seconds` |
| Redirect hops | 10 | (fixed) |
