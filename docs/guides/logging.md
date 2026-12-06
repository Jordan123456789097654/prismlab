# Logging

PrismLab writes log lines to the terminal (and to the platform's log, on Railway). The `log_level` setting controls how much is recorded.

## Levels

| Level | What is logged |
| --- | --- |
| `full` | Every request URL, status code, response size, debug output, and errors. This is the default. |
| `basic` | Info, warnings, and errors. No URLs or debug lines. |
| `none` | Errors only. |

Errors always appear regardless of level.

Set the level in [`prismlab.config.txt`](../config.md):

```text
log_level = basic
```

## Log line format

Each line has an ISO-8601 timestamp, a fixed-width level tag, and the message:

```text
2026-12-06T15:10:04.123Z INFO  PrismLab 1.0.0 listening on http://0.0.0.0:8080
2026-12-06T15:10:04.456Z INFO  [api] 203.0.113.7 GET https://example.com/ 200 1234 B
2026-12-06T15:10:04.789Z DEBUG [api] proxy round-trip 143 ms
```

When the server is attached to a terminal (TTY), the level tag is printed in color:
`DEBUG` cyan · `INFO` green · `WARN` yellow · `ERROR` red.
Colors are suppressed automatically when the output is piped or redirected.

Addon log lines are prefixed with `[addon-id]` so you can filter by addon:

```text
2026-12-06T15:10:05.012Z INFO  [my-addon] loaded 1.0.0
2026-12-06T15:10:05.034Z WARN  [my-addon] rate limit almost reached
```

## Privacy

Full logs record every site your users open, with their IP addresses. Before choosing `full`:

- Tell your users what is logged.
- Rotate or delete logs regularly.
- Use `basic` for a public server.

## Reading logs on Railway

Open your service in the Railway dashboard and select **Deployments**, then **View logs**. See [Railway](../deploy/railway.md).

## Errors

Errors are always logged, even at `none`. An addon error looks like this:

```text
[addon] my-addon.js failed to load: SyntaxError: Unexpected token
```

See [Addon troubleshooting](../addons/troubleshooting.md).
