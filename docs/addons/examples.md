# Addon examples

These addons are complete and can be copied into `addons/`. Each one shows one idea.

## 1. Hello

Logs a message at startup. Good for checking that addons load.

```js
/*
 * name: Hello
 * description: Logs a message when the server starts.
 * version: 1.0.0
 */
export default function (prism) {
  prism.server.onStart(({ port }) => {
    prism.log.info(`PrismLab is on port ${port}. Hello!`);
  });
}
```

## 2. Security headers

Adds common security headers to every proxied response.

```js
/*
 * name: Security headers
 * description: Adds X-Content-Type-Options and Referrer-Policy to responses.
 * version: 1.0.0
 */
export default function (prism) {
  prism.request.onResponse((res) => {
    res.headers["x-content-type-options"] = "nosniff";
    res.headers["referrer-policy"] = "no-referrer";
  });
}
```

## 3. Dark demo

Adds a dark-mode toggle to the demo toolbar.

```js
/*
 * name: Dark demo
 * description: Adds a dark-mode toggle button to the demo.
 * version: 1.0.0
 */
export default function (prism) {
  prism.demo.addButton({
    id: "dark",
    label: "Dark",
    icon: "moon",
    title: "Toggle dark mode",
    onClick: ({ page }) => page.document?.body?.classList.toggle("prism-dark"),
  });
}
```

## 4. Request logger

Writes each request to the log at debug level. Useful when you are debugging a site.

```js
/*
 * name: Request logger
 * description: Logs each proxied request at debug level.
 * version: 1.0.0
 */
export default function (prism) {
  prism.request.onRequest((req) => {
    prism.log.debug(`${req.method} ${req.url}`);
  });
}
```

## 5. Blocked words

Refuses requests to addresses that contain a listed word.

```js
/*
 * name: Blocked words
 * description: Refuses requests whose address contains a word from the list.
 * version: 1.0.0
 */
const WORDS = ["example-banned"];

export default function (prism) {
  prism.request.onRequest((req) => {
    if (WORDS.some((w) => req.url.includes(w))) {
      return { block: true, status: 403, message: "This address is blocked." };
    }
  });
}
```

## 6. Keyboard shortcut

Adds a shortcut to reload the page.

```js
/*
 * name: Reload shortcut
 * description: Adds Ctrl+Shift+R to reload the current page.
 * version: 1.0.0
 */
export default function (prism) {
  prism.demo.addShortcut("Ctrl+Shift+R", ({ page }) => page.reload());
}
```

## 7. Visit counter (accounts and history)

Counts history visits and logs the total at startup.

```js
/*
 * name: Visit counter
 * description: Counts history visits and logs the total each hour.
 * version: 1.0.0
 */
export default function (prism) {
  let visits = 0;
  prism.history.onVisit(() => {
    visits += 1;
  });
  setInterval(() => prism.log.info(`Visits this run: ${visits}`), 3_600_000);
}
```

## 8. Addon with its own route

Adds an endpoint that returns the addon's version.

```js
/*
 * name: Version route
 * description: Adds /addons/version-route/info with the addon version.
 * version: 1.0.0
 */
export default function (prism) {
  prism.server.route("GET", "/info", (req, res) => {
    res.json({ addon: prism.addon.name, version: prism.addon.version });
  });
}
```

Served at `/addons/version-route/info`.
