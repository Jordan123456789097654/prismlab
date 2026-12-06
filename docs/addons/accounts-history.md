# Accounts and history

Accounts and history are optional features. An addon can add them, or respond to them, through the `prism.accounts` and `prism.history` hooks.

## Accounts

Accounts are off by default. The core server does not require sign-in. Turn accounts on by adding an addon that provides them.

### Listening for sign-in

```js
prism.accounts.onSignIn(({ user }) => {
  prism.log.info(`Signed in: ${user.id}`);
});

prism.accounts.onSignOut(({ user }) => {
  prism.log.info(`Signed out: ${user.id}`);
});
```

The `user` object has an `id` and a `displayName`. It does not include a password.

### Storing data per user

The core does not store user data. An addon that needs storage should use its own file or database, keyed by `user.id`.

!!! warning "Keep personal data safe"
    If an addon stores personal data, tell users what is kept, where it is kept, and how to delete it. Follow the rules that apply where you run the server.

## History

History records the pages a user visits in the demo. It stays in the browser by default.

### Listening for visits

```js
prism.history.onVisit(({ url, title, time }) => {
  prism.log.debug(`Visited ${url} at ${new Date(time).toISOString()}`);
});
```

### Listing history

```js
const recent = await prism.history.list({ limit: 20 });
```

`list` returns the newest entries first. Each entry has `url`, `title`, and `time`.

## Where history is stored

| Setup | Where history lives |
| --- | --- |
| Default | The browser (localStorage). Nothing on the server. |
| An addon that stores history | Wherever that addon saves it. |

## Privacy checklist

- Say whether history is saved, and where.
- Let users clear it.
- Do not log full history to the server log. Use `log_level = basic` if you must log.
