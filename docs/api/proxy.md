# Proxy

`GET /api/v1/proxy` fetches a web address through PrismLab and returns the response.

## Request

```bash
curl "http://localhost:8080/api/v1/proxy?url=https%3A%2F%2Fexample.com"
```

| Parameter | Required | Description |
| --- | --- | --- |
| `url` | Yes | The address to fetch. Must start with `http://` or `https://`. URL encode it. |

## Response

The response body is the fetched page, with the same status code and content type as the original server. PrismLab adds these headers:

| Header | Meaning |
| --- | --- |
| `x-prism-url` | The address that was fetched. |
| `x-prism-addons` | Comma-separated IDs of the addons that changed this response. |
| `x-prism-duration-ms` | How long the fetch took. |

## What gets blocked

The request is refused with `403` when:

- The address is on the blocklist. See [Blocklist](../guides/blocklist.md).
- The address points to a private or local network address (for example `localhost` or `192.168.x.x`), when that protection is on. See [Security](../guides/security.md).
- The address is not `http` or `https`.

## Size and time limits

- Responses over `max_response_mb` are cut off with `413 Payload Too Large`.
- Requests over `timeout_seconds` stop with `504 Gateway Timeout`.

## Rewriting

For HTML, the proxy rewrites links so the page keeps working through PrismLab. The result is what a browser would show. For plain JSON and binary files, the proxy passes the bytes through unchanged, except for addon header changes.

## Example: fetch and save

```bash
curl -L -o page.html "http://localhost:8080/api/v1/proxy?url=https%3A%2F%2Fexample.com"
```

## Status codes

| Code | Meaning |
| --- | --- |
| `200` | Fetched. The body is the page. |
| `400` | Missing or invalid `url`. |
| `403` | Blocked. |
| `413` | Response too large. |
| `429` | Rate limit reached. |
| `502` | The site could not be reached. |
| `504` | Timed out. |
