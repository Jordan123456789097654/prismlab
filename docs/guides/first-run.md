# Your first run

This guide walks you through the demo and the server for the first time, step by step. Read [Installation](../getting-started.md) first.

## Step 1: Start the server

From the project root:

```bash
node server.js
```

You should see a message like this in the terminal:

```text
PrismLab listening on http://localhost:8080
Loaded 0 addons from addons/
Limits: 300 requests/minute per IP, 64 MB response cap, 60 s timeout
```

If you see `Loaded 0 addons`, that is normal. You have not added any yet.

## Step 2: Open the demo

Go to <http://localhost:8080>. The demo opens a new tab with the start page.

## Step 3: Browse a site

1. Click the address bar.
2. Type `example.com`.
3. Press Enter.

The page loads inside the demo. Notice that the address bar shows the address you typed, not the address PrismLab used internally.

## Step 4: Use tabs

- Press `Ctrl+T` (or `Cmd+T` on Mac) to open a new tab.
- Press `Ctrl+W` to close the current tab.
- Click a tab to switch to it.

## Step 5: Use back and forward

- Press `Alt+Left` to go back and `Alt+Right` to go forward.
- Or use the arrow buttons next to the address bar.

Each tab has its own history.

## Step 6: Check the settings

Open the settings page from the gear icon. You can change:

- The theme (dark or light)
- The default search engine
- Clear browsing data (cookies for proxied sites)

## Step 7: Check the status page

Open <http://localhost:8080/api/v1/status> in a new browser tab. The response is JSON and includes the server version, the number of loaded addons, and the current limits.

## What to do if a site does not load

Some sites block being shown inside another page. The demo shows a warning for these. Click **Open in new tab** to view the site in a separate tab. See [Troubleshooting](troubleshooting.md) for more causes.

## Stop the server

Press `Ctrl+C` in the terminal.
