# Troubleshooting

Use this page to find and fix common problems. Each section starts with the symptom, then the likely causes, then the fix.

## The server does not start

**Symptom:** `node server.js` exits right away.

| Likely cause | How to check | Fix |
| --- | --- | --- |
| Config error | The message names a line in the config | Fix that line. See [Config](../config.md). |
| Port in use | `EADDRINUSE` in the message | Change `port`, or stop the other program. |
| Build not run | `Cannot find module` | Run `./cv build` first. |
| Wrong Node version | `SyntaxError` on modern syntax | Use Node 22 or newer. |

## The demo page is blank

**Symptom:** The page loads but shows nothing.

1. Open the browser's developer tools (F12) and check the console for errors.
2. Check that `demo_enabled = yes` in the config.
3. Check that the build finished without errors.
4. Hard-refresh the page (`Ctrl+F5`).

## A site does not load

**Symptom:** The address bar changes, but the page is blank or shows an error.

| Likely cause | What you see | Fix |
| --- | --- | --- |
| Site blocks embedding | The demo shows a frame warning | Open it in a new tab from the demo. |
| Site is blocked | `403 blocked` in the error | Check [Blocklist](blocklist.md). |
| Site is slow | `504` or a timeout | Raise `timeout_seconds`. |
| Site is too big | `413` | Raise `max_response_mb`. |
| Site is down | `502` | Check the site in a normal browser. |
| Site detects proxies | Page loads but features fail | Expect partial support. See [FAQ](faq.md). |

## Images or scripts are missing

- Check the log for failed requests to the same site.
- Check your rate limit. A page with many assets may hit `429`.
- Check for addons that block requests. See [Addon troubleshooting](../addons/troubleshooting.md).

## Login does not work

- Cookies are stored in the browser. Check that cookies are allowed for the demo.
- Sites that use strict security checks may refuse logins through a proxy.

## `429 Too Many Requests`

You are over the rate limit. Wait the number of seconds in the `Retry-After` header, or raise `rate_limit_per_minute` if the limit is too low for your use. See [Limits](limits.md).

## Addons do not load

See [Addon troubleshooting](../addons/troubleshooting.md).

## The API returns HTML instead of JSON

- Check the URL starts with `/api/v1/`.
- Check `api_enabled = yes`.
- Check you are not calling the demo path by mistake.

## Changes do not show up

- Restart the server after changing the config or addons.
- Rebuild after changing source code: `./cv build`.
- Hard-refresh the browser to clear cached files.

## Railway deploy fails

See [Railway](../deploy/railway.md#common-problems).

## Still stuck

Open an issue on GitHub with:

- What you expected and what happened.
- The steps to reproduce it.
- Your config, with secrets removed.
- The relevant log lines.
- Your Node, pnpm, and Rust versions.
