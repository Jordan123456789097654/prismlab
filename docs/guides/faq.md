# FAQ

## What is PrismLab?

An open source web proxy. It fetches web pages through your server, so the page runs in the browser through PrismLab. You can extend it with addons and control it with one config file.

## Is PrismLab a fork of Scramjet?

No. PrismLab is not a fork of Scramjet. It was inspired by Scramjet by Mercury Workshop; some components are adapted from it and are being rewritten. Both projects are licensed under AGPL-3.0. See [Credits](../credits.md).

## Does PrismLab work with every website?

No. Many sites work. Some sites detect proxies, use unusual code, or block embedding. Expect partial support, especially for sites with heavy scripts or strict security.

## Do I need an account?

No. The first release has no accounts in the core. Addons can add accounts if you want them.

## Do I need an API key?

No. The API is open. Rate limits are the protection.

## Is my browsing data stored on the server?

By default, no. History and settings stay in your browser. Logs on the server can record URLs if `log_level = full`. See [Logging](logging.md).

## Can I use PrismLab on my phone?

The demo has a mobile layout. Some features, such as keyboard shortcuts, need a keyboard.

## Where do I report a bug?

On the [GitHub issues page](https://github.com/Jordan123456789097654/prismlab/issues). See [Troubleshooting](troubleshooting.md) first.

## How do I add a feature?

Write an addon first. Many features can be done that way without changing the core. See [Writing an addon](../addons/writing.md).

## Can I sell or host PrismLab commercially?

The AGPL-3.0 license lets you do that, with one condition. If you run a modified version and let people use it over a network, you must make your modified source available to them. Read the license for the full terms.

## Why is the blocklist a text file?

So it can be read, reviewed, and tracked in git. See [Blocklist](blocklist.md).

## Why are the docs on GitHub Pages?

The docs live in the same repository as the code, so they change with the code. See [Publishing these docs](../deploy/github-pages.md).

## Why does the config use `.txt` instead of JSON?

Plain `key = value` lines are easy for site owners to read and edit without knowing JSON. See [Config](../config.md).
