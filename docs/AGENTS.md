# docs

The content of the documentation site. `website/` renders it - `npm run build-website-local` builds only the current branch, which is how a change here is previewed.

## Target environment

ESLint checks Markdown text throughout the docs. Outside blog posts and their translations it also lints fenced JavaScript and JSON examples without running them.

Snippets show the library from the consumer's side, so they use modern syntax - the opposite of the ES5 rule that governs the polyfill sources. Do not carry the implementation style into examples, or the examples into the implementation.

## What is hand-written

- `web/docs/` - the reference pages, grouped into `features/ecmascript/`, `features/proposals/` and `features/web-standards/`, plus `usage.md`, `engines.md`, `typescript-type-definitions.md` and `missing-polyfills.md`
- `web/index.md`, `web/404.md`
- the blog posts at the top level of this directory; `zh_CN/` holds Chinese translations of those same posts, under the same file names. The build copies files and skips directories, so those translations reach no page today

Everything else under `web/` is produced by the site build and gitignored: `web/blog/` comes from the posts above, and `web/changelog.md`, `web/contributing.md`, `web/security.md` are copies of `CHANGELOG.md`, `CONTRIBUTING.md` and `SECURITY.md` from the repository root. Edit the sources. Leave historical posts and translations alone except for currently broken repository links.

## Rules

- Each item in `web/docs/menu.json` needs a non-empty `title` and either a page `url` or a non-empty list of `children`. The site build fails if a reference page is missing from the menu or listed twice
- Internal links go through the `{docs-version}` placeholder, which the build replaces with the path of the version being rendered. A hard-coded version in a link breaks every other version of the site
- Keep `Modules` and `Examples` headings plural for stable anchors. Built-in signatures are pseudocode. Argument and callback result types describe coercion targets, return types describe actual results and `?` indicates that omission matters.
- In examples use `// => value` for an expression the playground should print and `// -> text` for output already printed. Use a plain comment for explanation.
- A feature page follows the shape of its neighbours rather than a fixed template - the built-in signatures and the entry points are on nearly all of them, a specification link and a module name on most, examples and a link to the type definitions on many. Copy the closest existing page instead of inventing a layout
