# Security

PrismLab fetches web pages on behalf of other people. That makes it a target for abuse, and it can reach things it should not if you do not configure it carefully. This page explains the risks and what to do about them.

!!! warning "Read this before you expose PrismLab"
    A public proxy can be used to hide traffic, to attack other sites, or to reach your internal network. Set the limits, the blocklist, and the network rules before you share your server's address.

## Threat overview

| Risk | What could happen | What reduces it |
| --- | --- | --- |
| Abuse by strangers | Your server is used for spam, scraping, or attacks. | Rate limits, blocklist, a private server. |
| Internal network access | A request reaches `localhost`, `192.168.x.x`, or cloud metadata addresses. | Block private addresses (see below). |
| Malicious addons | An addon reads files or sends data out. | Review addons, keep the folder in git. |
| Data exposure | Logs reveal where users browse. | Use `log_level = basic`, rotate logs. |
| Open API | Anyone can use the API. | Rate limits, or a private network. |
| Resource exhaustion | Many large requests use up memory. | Size and time limits, connection limits. |

## Private network access

A proxy that fetches any address can be told to fetch `http://127.0.0.1` or `http://10.0.0.5`. That reaches services that only your machine or network can see.

PrismLab should refuse these address ranges:

- `127.0.0.0/8` and `::1` (this machine)
- `10.0.0.0/8`, `172.16.0.0/12`, and `192.168.0.0/16` (private networks)
- `169.254.0.0/16` (link-local, including cloud metadata services)
- `fc00::/7` and `fe80::/10` (IPv6 private)

!!! danger "Check this before you go public"
    The project owner chose to leave private-address blocking out of the first release. If you run a public server, you should enable that protection or run PrismLab on a network that has no sensitive services.

When checking a request, the server must check the address it actually connects to, not just the name in the URL. A name can point to a private address, and redirects can point to one too.

## Open API

The API has no keys. That is a deliberate choice for the first release. It means:

- Anyone who finds the address can use the proxy.
- Rate limits are the only control.
- You can see who is using it only through logs.

If that is too open for your use, run PrismLab on a private network, or put a reverse proxy with authentication in front of it.

## Addons

Addons run with the server's full access. Before you add one:

1. Read the whole file.
2. Check what network requests and file operations it makes.
3. Check where it sends any data.
4. Keep the `addons/` folder in git, so changes are visible.

## Secrets

- Do not commit secrets to git. Put them in environment variables.
- The config API hides keys, secrets, passwords, and tokens.
- Do not put secrets in addon files.

## Logs

`log_level = full` records every URL and client IP. This is useful for debugging, but it stores personal data. Use `basic` on public servers and delete logs you do not need.

## Keeping PrismLab up to date

- Watch the repository for security fixes.
- Rebuild and restart after updating.
- Remove addons you no longer use.

## Reporting a vulnerability

Please do not open a public issue for a security problem. Report it privately through the repository's security advisory feature on GitHub.

## Related pages

- [Limits and safety](limits.md)
- [Blocklist](blocklist.md)
- [Logging](logging.md)
