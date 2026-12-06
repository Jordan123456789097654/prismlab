# Contributing

Thank you for helping make PrismLab better. This page explains how to suggest changes, report bugs, and submit code.

## Ways to help

- **Report bugs.** Open an issue with steps to reproduce.
- **Suggest features.** Open an issue describing the problem first.
- **Write addons.** Share them in an issue or a pull request to the examples page.
- **Improve the docs.** Typos, unclear steps, and missing pages are all welcome.
- **Fix bugs.** Look for issues labeled `good first issue`.

## Before you start

1. Search existing issues to avoid duplicates.
2. For larger changes, open an issue first so we can agree on the approach.
3. Read [Building from source](guides/building.md).

## Making a change

1. Fork the repository on GitHub.
2. Create a branch with a clear name, such as `fix-blocklist-subdomains`.
3. Make your change. Keep each pull request focused on one thing.
4. Run the tests with `./cv test`.
5. Update the docs if behavior changed.
6. Commit with a clear message.
7. Open a pull request and describe what changed and why.

## Commit messages

Write the first line as a short summary in the present tense:

```text
Fix blocklist matching for subdomains

Matching was case sensitive, so Example.com did not block example.com.
```

## Docs changes

Docs are in `docs/` and built with MkDocs. Test your change locally:

```bash
pip install -r requirements-docs.txt
mkdocs build --strict
```

See [Publishing these docs](deploy/github-pages.md).

## Code of conduct

Be kind and assume good intent. Harassment, personal attacks, and abuse are not allowed in issues, pull requests, or discussions.

## Licensing

By contributing, you agree that your contribution is licensed under the same AGPL-3.0 license as the project.

## Reviews

A maintainer will review your pull request. Expect questions and requests for changes. This is normal and helps the project.
