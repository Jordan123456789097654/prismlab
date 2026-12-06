# How rewriting works

A website expects its links to point to the website. When the page is served through PrismLab, those links must point to PrismLab instead, or the browser would skip the proxy. The rewriter does that work.

## Why it is needed

Take this HTML:

```html
<a href="https://example.com/about">About</a>
<script src="/static/app.js"></script>
```

Without rewriting, clicking the link or loading the script goes straight to the website, bypassing PrismLab. With rewriting, both become proxy addresses:

```html
<a href="/prism/https/example.com/about">About</a>
<script src="/prism/https/example.com/static/app.js"></script>
```

## What is rewritten

| Location | Example |
| --- | --- |
| HTML attributes | `href`, `src`, `action`, `srcset`, `poster` |
| Inline styles and CSS | `url(...)`, `@import` |
| JavaScript | `fetch("...")`, `new URL("...")`, `location`, `window.open` |
| Redirect headers | `Location` |
| Cookies | Domain and path, so they stay scoped to the right site |

## Limits of rewriting

- Code that builds addresses in unusual ways can escape rewriting.
- Some sites detect proxies and change behavior.
- Heavy single-page apps may need extra work to run correctly.

When a page breaks, see [Troubleshooting](troubleshooting.md).

## Writing a rewrite addon

Addons can change rewriting with `prism.rewrite.onUrl` and `prism.rewrite.onHtml`. See [Addon hooks](../addons/hooks.md#prismrewrite).

Rewrite changes affect every page, so test them on several sites before you rely on them.

## Performance

Rewriting costs CPU time. Large HTML and JavaScript files take longer. The `max_response_mb` limit caps the worst case. See [Limits and safety](limits.md).
