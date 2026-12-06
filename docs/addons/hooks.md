# Addon hooks

This page lists everything an addon can use through the `prism` object.

!!! note "v1 API"
    The hooks below are the planned v1 API. Names may change before the first release. The addon status page lists the API version the server runs.

## prism.addon

Read-only information about the addon.

| Property | Type | Description |
| --- | --- | --- |
| `id` | string | The file name without `.js`. |
| `name` | string | From the header. |
| `version` | string | From the header. |
| `path` | string | Full path to the file. |

## prism.settings

Values from the addon's config section. Every value is a string, number, or boolean, depending on its type in the config.

```js
const theme = prism.settings.get("default_theme", "dark");
const showButton = prism.settings.getBoolean("show_button", true);
const limit = prism.settings.getNumber("limit", 10);
```

| Method | Returns |
| --- | --- |
| `get(key, fallback)` | Text value, or `fallback` when missing. |
| `getBoolean(key, fallback)` | `true` or `false`. |
| `getNumber(key, fallback)` | Number. |
| `has(key)` | `true` if the key is set. |

## prism.log

| Method | Use |
| --- | --- |
| `info(...args)` | Normal messages. |
| `warn(...args)` | Something unexpected, but the addon keeps working. |
| `error(...args)` | Something failed. |
| `debug(...args)` | Shown only when `log_level = full`. |

Every line is prefixed with the addon ID, such as `[hello]`.

## prism.server

### onStart(callback)

Runs once, after the server is listening.

```js
prism.server.onStart(({ port, version }) => {
  prism.log.info(`Listening on ${port}, PrismLab ${version}`);
});
```

### onStop(callback)

Runs when the server is shutting down. Use it to close files or timers.

### onRequest(callback)

Runs before each proxied request (made through `/api/v1/proxy`) is sent to the site. It does not run for API calls, the demo, or addon routes. Return `{ block: true, status: 403, message }` to refuse the request.

```js
prism.server.onRequest((req) => {
  if (req.headers["user-agent"]?.includes("badbot")) {
    return { block: true, status: 403, message: "Not allowed." };
  }
});
```

### route(method, path, handler)

Adds a new endpoint under `/addons/<addon-id>/`. Only use paths under that prefix.

```js
prism.server.route("GET", "/hello", (req, res) => {
  res.json({ message: "hi" });
});
```

Served at `/addons/<addon-id>/hello`.

## prism.rewrite

Hooks that change how addresses are rewritten. Changes here affect every proxied page.

### onUrl(callback)

Runs before each URL is rewritten. Return a new URL string to change it, or `undefined` to leave it.

```js
prism.rewrite.onUrl((url) => {
  if (url.hostname === "old.example.com") {
    url.hostname = "new.example.com";
  }
});
```

### onHtml(callback)

Runs on each HTML document after rewriting. Receives the HTML string and returns the new HTML.

```js
prism.rewrite.onHtml((html) => html.replace("</head>", "<meta name='prism' content='1'></head>"));
```

Only change HTML if you need to. Rewriting is complex, and mistakes break pages.

## prism.request

Hooks that change requests and responses.

### onRequest(callback)

Runs before a proxied request is sent. Change `req.headers` or return `{ block: true }`.

```js
prism.request.onRequest((req) => {
  req.headers["accept-language"] = "en-US";
});
```

### onResponse(callback)

Runs after the response arrives, before it goes to the browser. Change `res.headers` or `res.body`.

```js
prism.request.onResponse((res) => {
  res.headers["x-prism"] = "1";
});
```

Headers PrismLab always removes, such as cookies for other sites, cannot be added back by an addon.

## prism.demo

Adds to the browser demo. Full details are in [Demo UI](demo-ui.md).

- `addButton(options)`
- `addPanel(options)`
- `addShortcut(keys, handler)`
- `addSettingsSection(options)`

## prism.accounts

Account events. Only works when accounts are enabled.

- `onSignIn(callback)`
- `onSignOut(callback)`

See [Accounts and history](accounts-history.md).

## prism.history

Browsing history events. Only works when history is enabled in the demo.

- `onVisit(callback)`
- `list(options)`

See [Accounts and history](accounts-history.md).

## Errors inside hooks

If a hook throws an error:

- For server and request hooks, the request fails with a `500` response and the error is logged.
- For startup hooks, the addon is marked as failed and the others keep loading.

The error is always logged with the addon ID.
