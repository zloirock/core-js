# docs

The content of the documentation site. `website/` renders it - `npm run build-website-local` builds only the current branch, which is how a change here is previewed.

## Target environment

ESLint checks Markdown text throughout the docs. Outside blog posts and their translations it also lints fenced JavaScript and JSON examples without running them.

Snippets show the library from the consumer's side, so they use modern syntax - the opposite of the ES3 rule that governs the polyfill sources. Do not carry the implementation style into examples, or the examples into the implementation.

## What is hand-written

- `web/docs/` - the reference pages under `features/`, plus `usage.md`, `engines.md` and `missing-polyfills.md`
- `web/index.md`, `web/404.md`
- dated Markdown posts at the top level. The blog copy step skips this guide and the translations in `zh_CN/`. Keep agent instructions outside `web/`, where the renderer discovers Markdown recursively.

Everything else under `web/` is produced by the site build and gitignored: `web/blog/` comes from the posts above, and `web/changelog.md`, `web/contributing.md`, `web/security.md` are copies of `CHANGELOG.md`, `CONTRIBUTING.md` and `SECURITY.md` from the repository root. Edit the sources. Leave historical posts and translations alone except for currently broken repository links.

## Rules

- Each item in `web/docs/menu.json` needs a non-empty `title` and either a page `url` or a non-empty list of `children`. The site build fails if a reference page is missing from the menu or listed twice
- Prefix links to `docs/` and `playground` with `{docs-version}/`. The build resolves the version and adds `h-` to Markdown heading fragments, including same-page links like `#examples`
- Link to shared pages without a version prefix. Use `./` for the homepage and the full heading ID for links such as `contributing#h-how-to-update-core-js-compat-data`
- Keep `Modules` and `Examples` headings plural for stable anchors. Built-in signatures are pseudocode. Argument and callback result types describe coercion targets, return types describe actual results and `?` indicates that omission matters.
- In examples use `// => value` for an expression the playground should print and `// -> text` for output already printed. Use a plain comment for explanation.
- Follow the closest feature page for signatures, entry points, specification links, module names and examples.
