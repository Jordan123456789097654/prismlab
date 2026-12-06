# Addons

These endpoints list addons and turn them on or off at runtime.

## List addons

`GET /api/v1/addons`

```bash
curl http://localhost:8080/api/v1/addons
```

```json
{
  "addons": [
    {
      "id": "dark-demo",
      "name": "Dark demo",
      "description": "Adds a dark-mode toggle button to the demo.",
      "version": "1.0.0",
      "status": "loaded",
      "enabled": true,
      "error": null
    },
    {
      "id": "broken",
      "name": "broken",
      "description": "",
      "version": null,
      "status": "failed",
      "enabled": false,
      "error": "SyntaxError: Unexpected token at line 4"
    }
  ]
}
```

### Status values

| Status | Meaning |
| --- | --- |
| `loaded` | The addon loaded and is running. |
| `disabled` | The addon loaded but is turned off. |
| `failed` | The addon could not load. `error` explains why. |

## Demo UI registry

`GET /api/v1/addons/ui`

Returns the UI components that enabled addons have registered through `prism.demo`.

```bash
curl http://localhost:8080/api/v1/addons/ui
```

```json
{
  "buttons": [
    { "addonId": "dark-demo", "id": "toggle-dark", "label": "Dark", "icon": "moon" }
  ],
  "panels": [],
  "shortcuts": [],
  "settingsSections": []
}
```

Only components from currently-enabled addons appear in the response.

## Enable an addon

`POST /api/v1/addons/:id/enable`

```bash
curl -X POST http://localhost:8080/api/v1/addons/dark-demo/enable
```

Response:

```json
{ "id": "dark-demo", "enabled": true }
```

## Disable an addon

`POST /api/v1/addons/:id/disable`

```bash
curl -X POST http://localhost:8080/api/v1/addons/dark-demo/disable
```

Response:

```json
{ "id": "dark-demo", "enabled": false }
```

## Notes

- Enabling and disabling takes effect right away for hooks that check for it on each call.
- Changes last until the server restarts. To make a change permanent, rename the file or remove it from `addons/`.
- You cannot add or remove an addon file through the API. Add files to the folder and restart.

## Errors

| Code | When |
| --- | --- |
| `404` | No addon with that ID. |
| `409` | The addon has failed and cannot be enabled. |
