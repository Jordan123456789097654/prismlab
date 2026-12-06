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
| 400 | `bad_request` | The request is missing something or has a bad value. |
| 403 | `blocked` | The address is blocked or not allowed. |
| 404 | `not_found` | The path or addon does not exist. |
| 409 | `conflict` | The change cannot be made right now. |
| 413 | `too_large` | The response is larger than `max_response_mb`. |
| 429 | `rate_limited` | Too many requests in one minute. |
| 500 | `internal_error` | Something went wrong on the server. Check the log. |
| 502 | `upstream_failed` | The website could not be reached. |
| 503 | `unavailable` | The server is starting or shutting down. |
| 504 | `timeout` | The request took longer than `timeout_seconds`. |

## Rate limit headers

Every response includes these headers:

| Header | Meaning |
| --- | --- |
| `x-ratelimit-limit` | Requests allowed per minute. |
| `x-ratelimit-remaining` | Requests left in this minute. |
| `x-ratelimit-reset` | Seconds until the count resets. |

When you get `429`, wait the number of seconds in `Retry-After` before trying again.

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
