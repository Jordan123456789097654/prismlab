# @prismlab/controller

The PrismLab controller connects your page and the service worker, enabling the proxy to intercept and rewrite network requests in the browser.

## Install

```
npm install @prismlab/controller
```

## What it does

The controller is the bridge between:
- **Your page** (host page that loads the proxy UI)
- **The service worker** (intercepts and rewrites requests)
- **The transport** (libcurl or epoxy, connects to the Wisp server)

You do not normally use this package directly. The `@prismlab/bootstrap` package loads, downloads, and wires up the controller at runtime. Use this package if you need to access controller types or the served bundle paths.

## Bundle paths (served at runtime)

The bootstrap package serves these files automatically:

| URL (default)                        | Purpose                                   |
|--------------------------------------|-------------------------------------------|
| `/controller/controller.api.js`      | Main controller API (IIFE, sets global)   |
| `/controller/controller.inject.js`   | Injected into every proxied page          |
| `/controller/controller.sw.js`       | Loaded by the service worker              |

## Path export

```js
import { controllerPath } from "@prismlab/controller/path";
// controllerPath is the absolute path to the controller's dist/ directory
```

Useful if you are serving the controller files yourself instead of relying on bootstrap's download.

## Minimal example (with bootstrap)

See `@prismlab/bootstrap` for the full self-hosted setup. The controller is not loaded manually in a typical project.

## License

AGPL-3.0-only
