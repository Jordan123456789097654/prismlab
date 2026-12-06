# Addons

Addons add features to PrismLab without changing its core code. An addon is one JavaScript file. You drop it into the `addons/` folder, restart the server, and it works.

## The idea in one minute

1. You find or write an addon, for example `dark-demo.js`.
2. You copy it into `addons/`.
3. You restart the server.
4. PrismLab loads it on start and runs its code.

You do not edit PrismLab's core files, and you do not rebuild.

## What addons can do

| Capability | Example |
| --- | --- |
| Change how URLs are rewritten | Send one site's requests through a different route |
| Change requests and responses | Add or remove headers |
| Add to the demo | Add a button to the toolbar |
| Run on the server | Log every request to a file |
| Add accounts and history features | Save browsing history per signed-in user |

## Trust

Addons run with the same power as the server. An addon can read files, make network requests, and change any response.

- Only add addons whose source you have read.
- Treat addons from other people like any other code you download.
- Keep your addons folder in git, so you can see every change.

See [Security](guides/security.md).

## Read next

- [Writing an addon](addons/writing.md) covers the file format and a first addon.
- [Addon hooks](addons/hooks.md) lists everything an addon can use.
- [Demo UI](addons/demo-ui.md) covers adding buttons and panels.
- [Accounts and history](addons/accounts-history.md) covers account and history features.
- [Settings](addons/settings.md) covers per-addon config.
- [Examples](addons/examples.md) has complete addons you can copy.
- [Troubleshooting addons](addons/troubleshooting.md) covers errors.
