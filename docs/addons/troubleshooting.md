# Addon troubleshooting

Use this page when an addon is missing, fails to load, or does not do what you expect.

## The addon is not listed

1. Check the file is in `addons/` and ends in `.js`.
2. Check the file name has no spaces. Use dashes.
3. Check the server was restarted after you added the file.
4. Open `/api/v1/addons`. The list shows every file PrismLab found and its status.

## The addon is listed as "failed"

The status shows the reason. Common causes:

| Message | Cause | Fix |
| --- | --- | --- |
| `SyntaxError` | The JavaScript is invalid. | Check the line in the error and fix it. |
| `missing default export` | The file does not `export default` a function. | Add `export default function (prism) { ... }`. |
| `missing header` | The comment at the top is missing `name` or `version`. | Add the header block. See [Writing an addon](writing.md). |
| `unknown hook` | A hook name is wrong. | Check the spelling against [Addon hooks](hooks.md). |
| `requires PrismLab` | The addon needs a newer version. | Update PrismLab or use an older addon. |

## The addon loads but does nothing

- Check the terminal for log lines with the addon's ID.
- Make sure the hook you used runs for your case. A `prism.demo` button only appears in the demo, not in the API.
- Check the settings section. A setting that is `no` may turn the feature off.

## An error appears on every request

Your hook throws an error on each request. The request fails with a `500` response. Look in the log for the addon ID and the stack trace, then fix the code. Use `try` and `catch` inside hooks that run per request.

## Addons conflict

Two addons that change the same header or the same page can conflict. The one that loads later wins. Set `addon_order` in the config to choose the order:

```text
addon_order = security-headers, dark-demo
```

## Reloading

Addons are read on start. After you change an addon, restart the server. There is no hot reload in v1.

## Getting help

Open an issue with the addon's source (or a link to it), the log lines from startup, and your config file with secrets removed.
