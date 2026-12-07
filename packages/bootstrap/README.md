# @prismlab/bootstrap

The easiest way to add a PrismLab web proxy to any Node.js server.

`@prismlab/bootstrap` downloads the PrismLab controller, scramjet rewriter, and transport bundles from npm at startup, then serves them and wires up everything a proxied page needs. You bring an HTTP server; bootstrap handles the rest.

## Install

```
npm install @prismlab/bootstrap express
```

## Minimal server (with hosted Wisp)

Create `server.js`:

```js
import http from "node:http";
import express from "express";
import { bootstrap } from "@prismlab/bootstrap";

// Proxy traffic goes through the shared hosted Wisp server.
const WISP_URL = "wss://prismlab.onboardops.org/wisp/";

const { routeRequest } = await bootstrap();
const app = express();

// Serve a custom bootstrap-init.js pointing at the hosted Wisp server.
app.get("/bootstrap-init.js", (_req, res) => {
    res.type("application/javascript");
    res.send(`async function initBootstrap() {
        function loadScript(url) {
            return new Promise((resolve, reject) => {
                const s = document.createElement("script");
                s.src = url;
                s.onload = resolve;
                s.onerror = () => reject(new Error("Failed to load " + url));
                document.head.appendChild(s);
            });
        }
        const reg = await navigator.serviceWorker.register("/sw.js", {
            type: "classic", updateViaCache: "none",
        });
        await navigator.serviceWorker.ready;
        const sw = reg.active || navigator.serviceWorker.controller;
        await loadScript("/scram/scramjet.js");
        await loadScript("/controller/controller.api.js");
        await loadScript("/scram/scramjet-utils.js");
        await loadScript("/clients/libcurl-client.js");
        const transport = new window.LibcurlTransport.LibcurlClient({
            wisp: "${WISP_URL}",
        });
        const { Controller, config } = window.$prismlabController;
        config.injectPath = "/controller/controller.inject.js";
        config.wasmPath   = "/scram/scramjet.wasm";
        config.scramjetPath = "/scram/scramjet.js";
        return new Controller({ serviceworker: sw, transport });
    }`);
});

// bootstrap's routeRequest serves /sw.js, /controller/*.js,
// /scram/scramjet.{js,wasm}, /scram/scramjet-utils.js,
// and /clients/libcurl-client.js.
app.use((req, res, next) => {
    if (routeRequest(req, res)) return;
    next();
});
app.use(express.static("public"));

http.createServer(app).listen(3030, () =>
    console.log("Listening on http://localhost:3030")
);
```

Add to your HTML page:

```html
<script src="/bootstrap-init.js"></script>
```

Then in your page script:

```js
const controller = await initBootstrap();
const frame = controller.createFrame(document.getElementById("proxy-frame"), {});
await frame.go("https://example.com");
```

## What bootstrap serves

| URL                                   | Content                              |
|---------------------------------------|--------------------------------------|
| `/bootstrap-init.js`                  | Inline init script (see above)       |
| `/sw.js`                              | Service worker (wraps controller SW) |
| `/controller/controller.api.js`       | Controller API (sets `$prismlabController`) |
| `/controller/controller.inject.js`    | Injected into every proxied page     |
| `/controller/controller.sw.js`        | Loaded by the service worker         |
| `/scram/scramjet.js`                  | Core rewriter bundle                 |
| `/scram/scramjet.wasm`                | WASM rewriter binary                 |
| `/scram/scramjet-utils.js`            | Proxy plugin utilities               |
| `/clients/libcurl-client.js`          | libcurl transport client             |

## API

```ts
import { bootstrap } from "@prismlab/bootstrap";

const { routeRequest } = await bootstrap(options?);
```

`routeRequest(req, res)` returns `true` and writes the response when the request matches a proxy bundle path, or `false` to let your own middleware handle it.

## License

AGPL-3.0-only
