# Architecture

This page explains how PrismLab is put together, for developers and for people who want to understand what happens when a page loads.

## The big picture

PrismLab has three parts that work together:

1. **The server.** A Node.js program that serves the demo, the API, and addons. It also makes the real requests to websites on behalf of the browser.
2. **The browser side.** Code that runs in the user's browser. It intercepts the requests a proxied page makes and sends them through the server.
3. **The rewriter.** A Rust-built module (compiled to WebAssembly) that changes web addresses and page code so they keep working through the proxy.

```text
Browser (demo)  -->  Service worker + controller  -->  PrismLab server  -->  Website
     ^                       |                              |
     |                       v                              v
     +-------- rewritten page <----- rewriter <----- response
```

## Request flow

When you open `example.com` in the demo:

1. The demo turns the address into a proxy address, such as `/prism/https/example.com/`.
2. The browser asks the server for that address.
3. The server checks rate limits, the blocklist, and addon request hooks.
4. The server fetches `https://example.com/` for real.
5. Addon response hooks run.
6. For HTML, JavaScript, and CSS, the rewriter changes the links and code so later requests also go through PrismLab.
7. The rewritten response goes back to the browser.
8. Anything the page requests later (images, scripts, data) goes through steps 2 to 7 again.

## The server

| Part | What it does |
| --- | --- |
| HTTP handler | Routes requests to the demo, the API, the proxy, or an addon. |
| Limits | Rate limits, connection limits, size caps, timeouts. |
| Blocklist | Checks each target domain. |
| Addon loader | Reads `addons/` on start and calls each addon. |
| Fetcher | Makes the outgoing request and streams the response back. |

## The browser side

| Part | What it does |
| --- | --- |
| Service worker | Catches requests the page makes and sends them to the proxy. |
| Controller | Tracks which proxied address each frame shows. |
| Bootstrap | Prepares the page's environment before its own code runs. |
| RPC | Sends messages between the demo and the service worker. |

## The rewriter

The rewriter is the most complex part. It:

- Parses HTML and rewrites `href`, `src`, `action`, and similar attributes.
- Parses JavaScript and rewrites URLs in code, such as `fetch("/data")`.
- Parses CSS and rewrites `url(...)` values.

The rewriter is written in Rust, compiled to WebAssembly, and loaded by the browser side. See [How rewriting works](rewriting.md).

## Storage

| Data | Where it lives |
| --- | --- |
| Demo settings and theme | The browser (localStorage). |
| Cookies for proxied sites | The browser, scoped per site. |
| Config | `prismlab.config.txt` on the server. |
| Addons | The `addons/` folder on the server. |
| Server data | None by default. |

## Why this design

- **Everything runs in the browser where it can.** Less work on the server and less data kept there.
- **Addons are plain files.** Easy to read, easy to review, and easy to remove.
- **One config file.** One place to look when something changes.

## Related pages

- [How rewriting works](rewriting.md)
- [Security](security.md)
- [Building from source](building.md)
