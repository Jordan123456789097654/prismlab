# Logging

PrismLab writes log lines to the terminal (and to the platform's log, on Railway). The `log_level` setting controls how much is recorded.

## Levels

| Level | What is logged |
| --- | --- |
| `full` | Every request URL, status code, response size, and error. This is the default. |
| `basic` | Errors, counts, and startup messages. No URLs. |
| `none` | Startup messages only. |

Set the level in [`prismlab.config.txt`](../config.md):

```text
log_level = basic
```

## What a full log line looks like

```text
2026-12-06 15:10:04 GET https://example.com/  200  1.2 KB  143 ms  203.0.113.7
2026-12-06 15:10:05 GET https://example.com/app.js  200  48 KB  61 ms  203.0.113.7
```

Each line has the time, method, target URL, status, size, duration, and the client IP.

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
