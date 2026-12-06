# PrismLab plan (decisions so far)

Inspired by Scramjet (AGPL-3.0-only, by Mercury Workshop); some components are adapted from it and are being rewritten. PrismLab is AGPL-3.0-only because adapted code is covered by Scramjet's AGPL-3.0.

## Decisions
- npm scope: @prismlab
- Git: fresh history (Scramjet history removed); Scramjet is still credited in the README and license notice
- Owner: personal GitHub account, public repo
- Logo: text wordmark in the MathLab style (logo.svg)
- Theme: dark indigo
- Demo: multiple tabs, back/forward, keyboard shortcuts, settings page (theme, search engine, clear data), mobile layout, frame-block warning
- Demo storage: none (no bookmarks or history)
- Search: DuckDuckGo default
- Node 22, pnpm, rspack (kept)
- Server: rate limit 300/min per IP, max concurrent connections per IP, 64 MB response cap, 60 s timeout
- Blocklist: text file in repo
- No login
- WebSockets: yes; form POST: yes; downloads: no
- Cookies: persist per browser
- Logging: full request URLs (privacy note: this logs what users visit)
- Tests: keep existing; CI on GitHub Actions
- Hosting: Railway, auto-deploy from main, 1 GB memory, HTTP allowed
- Rewrite JavaScript: yes
- Strip tracking headers: yes
- Server stores no user data
- Remove Scramjet playground, Discord, and docs links from the README
- Railway auto-deploy on push to main

## Addons
- Addons are single .js files with a manifest comment at the top.
- Owners drop files into addons/ in the main repo. They load on server start, alphabetically.
- Addon powers: change rewrites, change requests, add demo UI, run on server, add account and history features.
- Server-side addons are trusted (full server code). Owners review them before dropping them in.
- A failing addon is skipped and logged; the others still load.
- The proxy exposes a list of loaded addons, through an API endpoint and a status page.
- Each addon has its own settings section in the config.

## Config
- File: prismlab.config.txt (key = value lines), read on start.
- Each addon gets a settings section.

## API
- Base path: /api/v1, JSON responses.
- Endpoints: proxy URLs, list/enable/disable addons, server status, read config (no secrets).
- Auth: open API, rate limits only (no keys). Confirmed by the owner, who accepts the abuse risk.
