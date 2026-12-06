# Writing an addon

This page walks you through writing a complete addon from nothing.

## File rules

- The file is a single `.js` file in the `addons/` folder.
- The file name is the addon's ID. Use lower case letters, numbers, and dashes, for example `my-addon.js`.
- The file must be valid JavaScript (ES2020 or newer).
- The file must have a comment header with the name, description, and version.
- The file must export a default function that receives the `prism` object.

## The header

The header is a block comment at the top of the file. PrismLab reads it to show the addon in the status page.

```js
/*
 * name: My addon
 * description: Says hello in the console when the server starts.
 * version: 1.0.0
 * author: Your Name
 * license: MIT
 */
```

Fields:

| Field | Required | Description |
| --- | --- | --- |
| `name` | Yes | Display name. |
| `description` | Yes | One sentence about what the addon does. |
| `version` | Yes | Version number, such as `1.0.0`. |
| `author` | No | Your name or organization. |
| `license` | No | The license of the addon. |
| `min_prismlab` | No | Oldest PrismLab version the addon works with, such as `1.0.0`. |

## Your first addon

Create `addons/hello.js`:

```js
/*
 * name: Hello
 * description: Logs a message when the server starts.
 * version: 1.0.0
 */
export default function (prism) {
  prism.log.info(`Hello from ${prism.addon.name}!`);
}
```

Restart the server. You should see:

```text
[hello] Hello from Hello!
```

## Using the prism object

The function receives one object called `prism`. It has these parts:

| Part | Purpose |
| --- | --- |
| `prism.addon` | Information about this addon: `name`, `version`, `id`. |
| `prism.settings` | Values from this addon's config section. See [Settings](settings.md). |
| `prism.log` | Logging: `info`, `warn`, `error`, `debug`. |
| `prism.server` | Server hooks, such as `onStart` and `onRequest`. |
| `prism.rewrite` | Hooks that change URL rewriting. |
| `prism.request` | Hooks that change requests and responses. |
| `prism.demo` | Adds buttons and panels to the demo. See [Demo UI](demo-ui.md). |
| `prism.accounts` | Account events. See [Accounts and history](accounts-history.md). |
| `prism.history` | Browsing history events. See [Accounts and history](accounts-history.md). |

Full details are in [Addon hooks](hooks.md).

## A slightly bigger addon

This addon counts requests and logs the total every minute:

```js
/*
 * name: Request counter
 * description: Counts proxied requests and logs the total every minute.
 * version: 1.0.0
 */
export default function (prism) {
  let count = 0;

  prism.request.onRequest(() => {
    count += 1;
  });

  setInterval(() => {
    prism.log.info(`Requests in this run: ${count}`);
  }, 60_000);
}
```

## Testing an addon

1. Put the file in `addons/`.
2. Restart the server.
3. Check the terminal for the addon's log lines.
4. Open `/api/v1/addons` and confirm your addon is listed with `"status": "loaded"`.

If the addon is not listed, read [Addon troubleshooting](troubleshooting.md).

## Tips

- Keep addons small. One job per file.
- Do not use `process.exit`. It stops the whole server.
- Catch errors in code that runs per request. An error there is logged for that request only.
- Use `prism.log` instead of `console.log`. Logs then show the addon name.

## Next steps

- [Addon hooks](hooks.md) lists every hook.
- [Examples](examples.md) has more complete addons.
