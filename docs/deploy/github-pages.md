# Publishing these docs on GitHub Pages

These docs are built with [MkDocs](https://www.mkdocs.org/) and the Material theme. A GitHub Actions workflow builds them and publishes the result to GitHub Pages every time `docs/` or `mkdocs.yml` changes on `main`.

## What is already set up

| File | Purpose |
| --- | --- |
| `mkdocs.yml` | Site name, theme, navigation, and extensions. |
| `docs/` | The Markdown pages. |
| `.github/workflows/docs.yml` | Builds and deploys on push. |
| `requirements-docs.txt` | Python packages needed to build. |

## One-time setup on GitHub

1. Open the repository on GitHub.
2. Go to **Settings**, then **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Set the branch to `gh-pages` and the folder to `/ (root)`.
5. Save.

The first run of the workflow creates the `gh-pages` branch. After that, the site is live at:

```text
https://Jordan123456789097654.github.io/prismlab/
```

## Building locally

Install the Python packages and build:

```bash
pip install -r requirements-docs.txt
mkdocs serve
```

Open <http://127.0.0.1:8000>. The site reloads when you edit a page.

To check for broken links and other problems the same way the workflow does:

```bash
mkdocs build --strict
```

`--strict` fails the build on warnings, such as a link to a page that does not exist.

## Adding a page

1. Create the Markdown file under `docs/`.
2. Add it to the `nav:` section in `mkdocs.yml`.
3. Run `mkdocs build --strict`.
4. Commit and push.

## Writing style

- Start each page with a `#` heading.
- Use short paragraphs and tables for reference material.
- Use admonitions for warnings:

```markdown
!!! warning "Title"
    Text of the warning.
```

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Workflow fails with a broken link | Fix the link or the page name in `mkdocs.yml`. |
| Page is missing from the menu | Add it to `nav:` in `mkdocs.yml`. |
| Site shows the README instead | Check the Pages source is `gh-pages`. |
| Old version still shows | Wait a minute, or hard-refresh the browser. |
