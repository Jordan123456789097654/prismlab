# Blocklist

The blocklist is a plain text file that lists domains the proxy will refuse to load.

## Setup

1. Create `blocklist.txt` in the project root (or edit the existing one).
2. Add one domain per line.
3. Restart the server.

The file location is set by `blocklist` in [`prismlab.config.txt`](../config.md). The default is `blocklist.txt`.

## Format

```text
# Lines starting with # are comments.
# One domain per line. No http:// and no paths.
example-bad-site.com
ads.example.net
```

## How matching works

- A domain blocks itself and all of its subdomains.
  - `example.com` blocks `example.com`, `www.example.com`, and `video.example.com`.
- Matching is not case sensitive.
- Paths are ignored. `example.com/page` is treated as `example.com`.

## What a blocked request sees

The proxy returns a `403 Forbidden` response with a short message. The demo shows a blocked-site page.

## Tips

- Keep the list short and reviewed. Every entry is checked on every request.
- Commit `blocklist.txt` to git so changes are tracked.
- An empty file blocks nothing.
