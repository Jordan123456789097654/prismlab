# Glossary

Short definitions for terms used throughout the PrismLab docs.

**Addon**
A plain `.js` file placed in the `addons/` folder. PrismLab loads addons at startup without a rebuild. Each addon receives a `prism` object it uses to register hooks, settings, demo UI, and server routes. See [Addons](../addons.md).

**Blocklist**
A text file listing hostnames or patterns that the proxy refuses to fetch. One entry per line. Configured with the `blocklist` setting. See [Blocklist](../guides/blocklist.md).

**Proxy**
A server that makes HTTP requests on behalf of a client. PrismLab fetches web content server-side so the client's browser never contacts the target site directly.

**Rate limit**
A cap on the number of requests one IP address may make per minute. Controlled by `rate_limit_per_minute`. Requests over the limit receive a `429` response with a `Retry-After` header.

**Rewriter**
The browser-side component that intercepts and rewrites URLs in page content (HTML, CSS, JavaScript) so that all resource loads go through the PrismLab proxy instead of the network. The rewriter is currently being rewritten using a Rust/WebAssembly implementation in `packages/core/rewriter/`. See [How rewriting works](../guides/rewriting.md).

**Service worker**
A browser API that intercepts network requests made by a web page. PrismLab registers a service worker in the browser so it can redirect all page requests through the rewriter and proxy without modifying the original page's JavaScript.

**Wasm (WebAssembly)**
A binary instruction format that runs in the browser at near-native speed. PrismLab compiles the Rust rewriter to WebAssembly so the rewriting logic can run inside the service worker.

**Wisp**
A protocol for tunneling TCP connections over WebSocket. PrismLab uses Wisp to forward raw connections from the browser to upstream servers. See the [Wisp specification](https://github.com/MercuryWorkshop/wisp-protocol).
