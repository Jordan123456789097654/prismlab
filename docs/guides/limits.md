# Limits and safety

PrismLab has built-in limits so one user cannot overload the server. Each limit is set in [`prismlab.config.txt`](../config.md).

## Rate limit

`rate_limit_per_minute` caps the number of requests one IP address can make in one minute. The default is `300`.

- Requests over the limit get an HTTP `429 Too Many Requests` response.
- The response includes a `Retry-After` header in seconds.
- The count resets every minute.

A page with many images and scripts can use dozens of requests in seconds. 300 per minute is enough for normal browsing.

## Connection limit

`max_connections_per_ip` caps the number of connections open at the same time from one IP address. The default is `20`.

- This protects against one client opening hundreds of slow connections.
- Extra connections wait until an earlier one finishes.

## Response size

`max_response_mb` sets the largest response the proxy will pass through. The default is `64` (megabytes).

- Responses over the limit are stopped and return an error page.
- Large video and file downloads may hit this limit. Raise it if you need them.

## Timeout

`timeout_seconds` sets how long a single request can take before it is stopped. The default is `60`.

- Slow sites may time out. Raise the value if you see many timeouts.
- Very high values hold server resources longer.

## Choosing values for your server

| Server size | Suggested rate limit | Suggested connections | Suggested response cap |
| --- | --- | --- | --- |
| Small, personal | 300 | 20 | 64 MB |
| Shared with friends | 150 | 10 | 32 MB |
| Public | 100 | 6 | 16 MB |

## Built-in safety

- The proxy does not keep your browsing data on the server. Cookies are stored in your browser.
- The blocklist refuses domains you list. See [Blocklist](blocklist.md).
- Logging can be reduced. See [Logging](logging.md).

!!! warning "Private network addresses"
    Without a rule that blocks private addresses, a client can ask the server to reach `localhost` or other machines on your network. Read [Security](security.md) before exposing PrismLab on the internet.
