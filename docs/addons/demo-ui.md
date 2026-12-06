# Demo UI

The browser demo can be extended with addons. Your addon can add a toolbar button, a side panel, a keyboard shortcut, or a settings section.

## Adding a toolbar button

```js
/*
 * name: Dark demo
 * description: Adds a dark-mode toggle button to the toolbar.
 * version: 1.0.0
 */
export default function (prism) {
  prism.demo.addButton({
    id: "toggle-dark",
    label: "Dark",
    icon: "moon",
    title: "Toggle dark mode on the current page",
    onClick: ({ page }) => {
      page.document.body.classList.toggle("prism-dark");
    },
  });
}
```

| Option | Required | Description |
| --- | --- | --- |
| `id` | Yes | Unique ID within the addon. |
| `label` | Yes | Text shown on the button. |
| `icon` | No | A built-in icon name, such as `moon`, `star`, `code`, `history`. |
| `title` | No | Tooltip text. |
| `onClick` | Yes | Called with `{ page, tab }`. |

## Adding a side panel

```js
prism.demo.addPanel({
  id: "page-info",
  title: "Page info",
  render: ({ page, tab }) => {
    const el = document.createElement("div");
    el.textContent = `Current address: ${tab.url}`;
    return el;
  },
});
```

The panel opens from the toolbar. `render` returns a DOM element and is called each time the panel opens.

## Adding a keyboard shortcut

```js
prism.demo.addShortcut("Ctrl+Shift+D", ({ page }) => {
  page.document.body.classList.toggle("prism-dark");
});
```

Use shortcuts that do not clash with the demo's own shortcuts. The demo reports clashes in the log.

## Adding a settings section

```js
prism.demo.addSettingsSection({
  title: "Dark demo",
  fields: [
    { key: "auto", label: "Start in dark mode", type: "boolean", default: false },
  ],
});
```

Values saved here are stored in the browser, the same way as the demo's own settings.

## The page object

Callbacks receive a `page` object for the current tab:

| Property | Description |
| --- | --- |
| `page.url` | The address the page shows (not the internal one). |
| `page.document` | The page's document, if the page is on the same origin as the demo. |
| `page.window` | The page's window. |
| `page.reload()` | Reloads the page. |

Pages from other sites are isolated by the proxy. Your addon can only change them through the hooks, not by reaching into them directly.

## Limits

- Buttons appear in the order addons load.
- A panel should load quickly. Heavy work belongs in a background timer, not in `render`.
- The demo does not show addon UI in fullscreen mode.
