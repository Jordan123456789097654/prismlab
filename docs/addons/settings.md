# Addon settings

Each addon can read its own settings from `prismlab.config.txt`. This keeps addon options in one place.

## Adding a section

Add a section named after the addon's file name:

```text
# prismlab.config.txt

[dark-demo]
default_theme = dark
show_button = yes
max_items = 20
```

The addon file is `addons/dark-demo.js`. Its section is `[dark-demo]`.

## Reading settings

```js
export default function (prism) {
  const theme = prism.settings.get("default_theme", "light");
  const showButton = prism.settings.getBoolean("show_button", true);
  const maxItems = prism.settings.getNumber("max_items", 10);

  prism.log.info(`Theme: ${theme}, button: ${showButton}, max: ${maxItems}`);
}
```

Each reader takes the key and a fallback. The fallback is used when the key is missing or the value cannot be read as the requested type.

## Changing settings

Settings are read once when the server starts. Change the config file and restart the server.

## Validation

- Keys are case sensitive.
- A value that cannot be read as the requested type falls back to the default and logs a warning.
- Unknown keys are ignored.

## Secrets

Do not put secrets, such as passwords or API keys, in the config file if the file is committed to git. Use environment variables instead:

```text
api_key = ${MY_ADDON_KEY}
```

`${NAME}` is replaced with the value of the environment variable `NAME` when the server starts. If the variable is not set, the value is empty and a warning is logged.
