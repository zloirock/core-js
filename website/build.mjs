import { expandVersionsConfig, getBranchPreviewName, isNonEmptyString } from './scripts/helpers.mjs';
import fm from 'front-matter';
import { Marked, Renderer } from 'marked';
import { gfmHeadingId, getHeadingList } from 'marked-gfm-heading-id';
import markedAlert from 'marked-alert';
import { html as parse5Html, parseFragment } from 'parse5';
import config from './config/config.mjs';

const { outputFile, readFile, readJson, readdir, writeFile } = fs;
// Strip a leading UTF-8 BOM before reading headings or rendering Markdown.
const utf8 = new TextDecoder();

const branchArg = argv._.find(item => item.startsWith('branch='));
const BRANCH = branchArg ? branchArg.slice('branch='.length) : undefined;
const LOCAL = argv._.includes('local');
// a local build is served from the parent directory of the checkout
const BASE = LOCAL && BRANCH ? `/${ encodePath(path.basename(process.cwd())) }/website/dist/`
  : BRANCH ? `/branches/${ encodePath(getBranchPreviewName(BRANCH)) }/` : '/';
const VERSIONS = await getVersions();
const DEFAULT_VERSION = VERSIONS[0].path;
// the client strips this version from `.with-docs-version` links on the unversioned `docs/` pages; the links of a branch
// build have no version to strip
const LINKS_DEFAULT_VERSION = BRANCH ? '' : DEFAULT_VERSION;
const HEADING_ID_PREFIX = 'h-';
const NAME_BREAKS = /(?<=[^\s<>]{5}[./])(?=[(@A-Z[a-z{])|(?<=[^\s./<>]{7})(?=[A-Z][a-z]{3})/g;

let pagePath = '';
let pageMenu;

// These paths also form site URLs, including on Windows.
async function getAllMdFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) {
      const subFiles = await getAllMdFiles(fullPath);
      files.push(...subFiles);
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      files.push(fullPath);
    }
  }
  return files;
}

// The renderer looks for `{docs-version}/` and the client for the resolved version only at the start of a URL, `./` before
// it changes nothing. Its place is checked here: `check-links.mjs` can't tell a placeholder encoded by Marked from a
// literal `%7B`
function normalizeDocsUrl(url, location) {
  const result = url.replace(/^(?:\.\/)+(?=\{docs-version\}\/)/, '');
  if (result.replace(/^\{docs-version\}\//, '').includes('{docs-version}')) {
    throw new Error(`Expected "{docs-version}/" only at the start of ${ location }: ${ url }`);
  }
  return result;
}

const docsMenus = new Map();

async function getDocsMenu(version) {
  if (docsMenus.has(version)) return docsMenus.get(version);

  const jsonPath = BRANCH ? `${ config.docsDir }docs/menu.json` : `${ config.docsDir }${ version }/docs/menu.json`;
  const items = await readJson(jsonPath);

  let firstUrl;
  function render(entries, location) {
    if (!Array.isArray(entries)) throw new Error(`Expected an array at ${ location }`);
    if (!entries.length) throw new Error(`No documentation pages in ${ location }`);
    return entries.map((item, index) => {
      const at = `${ location }[${ index }]`;
      if (!isNonEmptyString(item?.title)) throw new Error(`Expected a non-empty string at ${ at }.title`);
      const { title, url, children } = item;
      if (children !== undefined) {
        if (url !== undefined) throw new Error(`Expected either url or children at ${ at }, not both`);
        return `<li class="collapsible"><button type="button" class="action">${ escapeLabel(title) }</button><ul>${ render(children, `${ at }.children`) }</ul></li>`;
      }
      if (!isNonEmptyString(url) || url !== url.trim() || url === '#') throw new Error(`Expected a page URL at ${ at }.url`);
      const href = normalizeDocsUrl(url, `${ at }.url`);
      firstUrl ||= href;
      const label = escapeLabel(title).replaceAll(/\S{15,}/g, name => name.replaceAll(NAME_BREAKS, '<wbr>'));
      return `<li><a href="${ href }" class="with-docs-version" data-default-version="${ LINKS_DEFAULT_VERSION }">${ label }</a></li>`;
    }).join('');
  }

  const html = `<ul><li>{versions-menu}</li>${ render(items, jsonPath) }</ul>`;
  const menu = { html, firstUrl };
  docsMenus.set(version, menu);
  return menu;
}

// a branch, a tag or a directory name as a URL path: each segment percent-encoded, `/` kept - the server decodes it back
function encodePath(name) {
  return name.split('/').map(encodeURIComponent).join('/');
}

// a label of a menu as HTML text, it can be a branch name; `$` too, since the versions menu goes to pages by `replace`
function escapeLabel(label) {
  return label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('$', '&#36;');
}

function getBundlesPath(version) {
  return path.posix.join(config.bundlesPath, encodePath(version.branch ?? version.tag));
}

async function buildVersionsMenuList(versions, currentPath, section) {
  let versionsMenuHtml = '<div class="dropdown-block">';
  for (const v of versions) {
    const activityClass = v.path === currentPath && !v.default ? ' class="active"' : '';
    const defaultBadge = v.default ? ' (default)' : '';
    const versionPath = v.default ? '' : `${ v.path }/`;
    versionsMenuHtml += `<a href="./${ versionPath }${ section }"${ activityClass }>${ escapeLabel(v.label) }${ defaultBadge }</a>`;
  }
  versionsMenuHtml += '</div>';

  return versionsMenuHtml;
}

async function buildVersionsMenu(versions, currentPath, section) {
  const innerMenu = await buildVersionsMenuList(versions, currentPath, section);
  // a page knows its version by the path, the menu shows its label
  const label = versions.find(v => v.path === currentPath)?.label ?? currentPath;

  return `<div class="dropdown versions-menu"><div class="dropdown-wrapper"><button type="button" class="current action">${
    escapeLabel(label) }</button>${ innerMenu }</div><div class="backdrop"></div></div>`;
}

let fileMetadata = {};

function metadata(markdown) {
  const { attributes, body } = fm(markdown);
  fileMetadata = { ...attributes };
  return body;
}

const hooks = {
  preprocess: metadata,
  processAllTokens(tokens) {
    // Only a top-level heading names the page, even if a quote has its own H1.
    fileMetadata.h1 = tokens.find(token => token.type === 'heading' && token.depth === 1);
    return tokens;
  },
};

function stripTags(html) {
  return html.replaceAll(/<[^<>]*>/g, '');
}

function decodeUrlPart(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// Read character references as the browser does, only for the lookup. Keep the serialized URL in the output.
function decodeHrefEntities(value) {
  return value.includes('&') ? parseFragment(`<a href="${ value }">`).childNodes[0].attrs[0].value : value;
}

function getPage(pages, url) {
  const pathname = path.posix.normalize(decodeUrlPart(url.split(/[#?]/, 1)[0]));
  return pages.get(pathname.replace(/\.html$/, '')) ?? pages.get(path.posix.join(pathname, 'index'));
}

// Collect explicit targets before adding the menus, whose IDs must not shadow Markdown headings.
function collectAnchors(node, headings, anchors) {
  for (const child of node.childNodes) {
    if (!child.attrs) continue;
    for (const { name, value } of child.attrs) {
      if (!value) continue;
      if (name === 'id' && !headings.has(value)) anchors.add(value);
      if (name === 'name' && child.tagName === 'a' && child.namespaceURI === parse5Html.NS.HTML) anchors.add(value);
    }
    collectAnchors(child, headings, anchors);
  }
}

// Only in-page and versioned Markdown links carry the marker. Match explicit anchors on the destination
// page (including its index alias) before folding the case for the heading lookup.
function resolveHeadingLinks(html, pages) {
  return html.replaceAll(/href="(?<page>[^"]*?)#\0(?<slug>[^"]*)"/g, (_, page, slug) => {
    const target = getPage(pages, decodeHrefEntities(page));
    const fragment = decodeUrlPart(decodeHrefEntities(slug));
    if (!target || target.anchors.has(fragment)) return `href="${ page }#${ slug }"`;
    const id = fragment.toLowerCase();
    const heading = [HEADING_ID_PREFIX + id, id].find(it => target.headings.has(it));
    return `href="${ page }#${ heading ? encodeURIComponent(heading) : slug }"`;
  });
}

// not empty, no scheme, no protocol-relative host, not an anchor, a query or a placeholder
function isRelativePath(href) {
  return !/^(?:$|[a-z][\d+\-.a-z]*:|\/\/|[#?{])/i.test(href);
}

// a copy of a repository file (see `copyCommonFiles`) refers to other repository files by paths relative to its place there
function resolveRepositoryPath(href, kind) {
  const { posix } = path;
  const [link] = href.split(/[#?]/, 1);
  const target = link.startsWith('/') ? posix.normalize(link.slice(1)) : posix.join(posix.dirname(fileMetadata.repoPath), link);
  // GitHub redirects between `tree` and `blob` anyway, the extension only saves the redirect
  kind ??= posix.extname(target) ? 'blob' : 'tree';
  return `${ config.repositoryURL }/${ kind }/${ encodePath(fileMetadata.repoBranch) }/${ target }${ href.slice(link.length) }`;
}

// Keep rendered post titles and previews out of the blog index's Markdown parser.
const blogFragments = [];

const renderer = {
  html({ text }) {
    if (pagePath !== 'blog/') return false;
    return text.replaceAll(/<!-- blog-fragment-(?<index>\d+) -->/g, (_, index) => blogFragments[index]);
  },
  // a paragraph with nothing but links to modules is a list in columns, each as wide as the longest name; the minimum
  // keeps the columns of the lists of one page in line
  paragraph({ tokens }) {
    const modules = [];
    for (const token of tokens) {
      if (token.type === 'link' && token.href.includes('/packages/core-js/modules/')) modules.push(token);
      else if (!/^(?:, | and |\.)$/.test(token.raw)) return false;
    }
    if (!modules.length) return false;
    // a character of monospace fonts takes 0.6em, `ch` is narrower in IE 11
    const width = (Math.max(25, ...modules.map(it => it.tokens[0].text.length)) * 0.61).toFixed(1);
    return `<ul class="modules" style="-webkit-column-width: ${ width }em; -moz-column-width: ${ width }em; column-width: ${ width }em">${ modules.map(it => `<li>${ this.parser.parseInline([it]) }</li>`).join('') }</ul>\n`;
  },
  // short code stays whole, long code can break at the end of a line: names also after a dot or a slash and between
  // words, but `core-js` itself stays whole
  codespan(token) {
    const html = Renderer.prototype.codespan.call(this, token);
    return token.text.length < 14 ? html : html.replace('<code', '<code class="long"')
      .replaceAll(NAME_BREAKS, '<wbr>')
      .replaceAll(/core-js(?:\(-pure\))?/g, '<nobr>$&</nobr>');
  },
  link(token) {
    let href = normalizeDocsUrl(token.href, `a link in ${ pagePath || 'index' }`);
    let prefix = '';
    let attributes = '';
    const inPage = href.startsWith('#');
    const withDocsVersion = inPage || href.startsWith('{docs-version}/');
    if (withDocsVersion) {
      prefix = inPage ? pagePath : '{docs-version}/';
      if (!inPage) href = href.slice(prefix.length);
      attributes = ` class="with-docs-version" data-default-version="${ LINKS_DEFAULT_VERSION }"`;
    } else {
      if (fileMetadata.repoPath && isRelativePath(href)) href = resolveRepositoryPath(href);
      if (/^https?:\/\//.test(href)) attributes = ' target="_blank" rel="noopener"';
    }
    // Marked escapes a literal `&` before `#`, leaving `&#` only in character references.
    // Mark the first fragment separator (including a character reference to '#') after serialization
    // so the marker stays distinct from a literal %00 in a URL.
    return Renderer.prototype.link.call(this, { ...token, href })
      .replace(/^<a href="(?<url>[^"]*)"/, (_, url) => {
        if (withDocsVersion) url = url.replace(/(?<!&)#|&num;|&#(?:0*35|[Xx]0*23);/, '#\0');
        return `<a href="${ prefix }${ url }"${ attributes }`;
      });
  },
  image(token) {
    if (!fileMetadata.repoPath || !isRelativePath(token.href)) return false;
    // `raw` is the file itself, `blob` is a page around it
    return Renderer.prototype.image.call(this, { ...token, href: resolveRepositoryPath(token.href, 'raw') });
  },
};

// Marked walks tokens in reverse plugin order. Keep the icons added by marked-alert out of the tab order in IE 11.
const alertIcons = {
  walkTokens(token) {
    if (token.type === 'alert' && !token.meta.icon.includes('focusable=')) {
      token.meta.icon = token.meta.icon.replace('<svg', '<svg focusable="false"');
    }
  },
};

const marked = new Marked();
marked.use(alertIcons, markedAlert(), gfmHeadingId({ prefix: HEADING_ID_PREFIX }));
marked.use({ hooks, renderer });

const headingIds = gfmHeadingId({ prefix: HEADING_ID_PREFIX });
const markedWithContents = new Marked();
markedWithContents.use(alertIcons, markedAlert(), headingIds);
markedWithContents.use({
  hooks,
  renderer: {
    ...renderer,
    heading(token) {
      // The plugin appends this heading to the list used by the table of contents.
      const html = headingIds.renderer.heading.call(this, token);
      return token.depth > 1 ? `${ headingWithAnchor(getHeadingList().at(-1)) }\n` : html;
    },
  },
});

// the toggle of a menu folded into a strip on narrow screens, a button for the keyboard; main.js keeps `aria-expanded`
function menuTrigger(controls, label) {
  return `<button type="button" class="mobile-trigger" aria-controls="${ controls }" aria-expanded="false" aria-label="${ label }"></button>`;
}

const ANCHOR_ICON = '<svg viewBox="0 0 16 16" version="1.1" width="16" height="16" aria-hidden="true" focusable="false"><path d="m7.775 3.275 1.25-1.25a3.5 3.5 0 1 1 4.95 4.95l-2.5 2.5a3.5 3.5 0 0 1-4.95 0 .751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018 1.998 1.998 0 0 0 2.83 0l2.5-2.5a2.002 2.002 0 0 0-2.83-2.83l-1.25 1.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042Zm-4.69 9.64a1.998 1.998 0 0 0 2.83 0l1.25-1.25a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042l-1.25 1.25a3.5 3.5 0 1 1-4.95-4.95l2.5-2.5a3.5 3.5 0 0 1 4.95 0 .751.751 0 0 1-.018 1.042.751.751 0 0 1-1.042.018 1.998 1.998 0 0 0-2.83 0l-2.5 2.5a1.998 1.998 0 0 0 0 2.83Z"></path></svg>';

// a heading with the link to itself; like the TOC, the anchor has the versioned path of its page, which the client
// strips on the `docs/` alias. Only the headings marked renders get it: a heading typed as raw HTML in the markdown and
// the headings of the blog previews, which come to the blog index already rendered, stay without an anchor
function headingWithAnchor({ id, level, text }) {
  return `<h${ level } id="${ id }" class="with-anchor">${ text }<a class="anchor with-docs-version" aria-labelledby="${ id }" data-default-version="${
    LINKS_DEFAULT_VERSION }" href="${ pagePath }#${ id }">${ ANCHOR_ICON }</a></h${ level }>`;
}

function buildMenus(html) {
  const headings = getHeadingList().filter(({ level }) => level > 1);
  let result = '<div class="wrapper">';
  if (pageMenu !== undefined) {
    result += `<div class="docs-menu sticky"><div class="container"><div class="docs-links" id="docs-links">${
      pageMenu }</div>${ menuTrigger('docs-links', 'Section menu') }</div></div>`;
  }
  result += `<div class="content">${ html }</div>`;
  if (headings.length && !Object.hasOwn(fileMetadata, 'disableContentMenu')) {
    result += `<div class="table-of-contents sticky"><div class="container">${
      menuTrigger('toc-links', 'Table of contents') }<div class="toc-links" id="toc-links">
          ${ headings.map(({ id, text, level }) => `<div class="toc-link"><a href="${
            pagePath }#${ id }" class="h${
            level } with-docs-version scroll-to" data-hash="#${ id }" data-default-version="${ LINKS_DEFAULT_VERSION }">${
            // the rendered heading without its tags: `raw` is the source of the slug, without entities
            // leave words with character references to CSS so a <wbr> can't split a reference
            stripTags(text).replaceAll(/\S{15,}/g, name => name.includes('&') ? name : name.replaceAll(NAME_BREAKS, '<wbr>')) }</a></div>`).join('\n') }
        </div></div></div>`;
  }
  return `${ result }</div>`;
}

// The title is itself a link in both the menu and the index.
const markedInline = new Marked({
  renderer: {
    codespan: renderer.codespan,
    link({ autolink, text, tokens }) {
      return autolink ? escapeLabel(text) : this.parser.parseInline(tokens);
    },
    html({ text }) {
      return /^<\/?a(?=[\s/>])/i.test(text) ? '' : false;
    },
  },
});

function getTitle() {
  const { h1 } = fileMetadata;
  return h1 ? markedInline.Parser.parseInline(h1.tokens, markedInline.defaults) : '';
}

let blogMenuCache = '';

async function buildBlogMenu() {
  if (blogMenuCache !== '') return blogMenuCache;

  // The index owns its heading IDs. Previews link to the headings on the post pages.
  const markedPreview = new Marked(alertIcons, markedAlert(), {
    hooks,
    renderer: {
      ...renderer,
      heading(token) {
        return token === fileMetadata.h1 ? '' : false;
      },
    },
  });

  const mdFiles = await getAllMdFiles(config.blogDir);
  mdFiles.reverse();
  let index = '---\ndisableContentMenu: true\n---\n# Blog\n\n';
  let menu = '<ul>';
  for (const mdPath of mdFiles) {
    if (mdPath.endsWith('/index.md')) continue;
    const content = utf8.decode(await readFile(mdPath));
    pagePath = mdPath.slice(config.docsDir.length, -3);
    const html = markedPreview.parse(content);
    if (!fileMetadata.h1) throw new Error(`H1 not found in ${ mdPath }`);
    const title = getTitle();

    // A separator inside a quote or <details> belongs to the preview.
    const { childNodes } = parseFragment(html, { sourceCodeLocationInfo: true });
    const hr = childNodes.find(node => node.tagName === 'hr');
    const preview = html.slice(0, hr?.sourceCodeLocation.startOffset);

    const match = mdPath.match(/(?<date>\d{4}-\d{2}-\d{2})-/);
    const date = match?.groups?.date ?? '';
    const fileName = mdPath.replace(config.blogDir, '').replace(/\.md$/i, '');
    menu += `<li><a href="./blog/${ fileName }">${ date }: ${ title }</a></li>`;
    index += `## [<!-- blog-fragment-${ blogFragments.push(title) - 1 } -->](./blog/${ fileName })\n\n`;
    if (date) index += `*${ date }*\n\n`;
    index += `<!-- blog-fragment-${ blogFragments.push(preview) - 1 } -->\n\n`;
  }
  menu += '</ul>';
  blogMenuCache = menu;
  const blogIndexPath = path.join(config.blogDir, 'index.md');
  await writeFile(blogIndexPath, index, 'utf8');
  echo(chalk.green(`File created: ${ blogIndexPath }`));

  return menu;
}

// what `{docs-version}/` of docs paths becomes: a branch build has one version and writes its pages without its directory
function docsVersionPath(version) {
  return BRANCH ? '' : `${ version }/`;
}

async function buildPlaygrounds(template, versions) {
  for (const version of versions) {
    await buildPlayground(template, version, versions);
  }
}

async function buildPlayground(template, version, versions) {
  const bundlesPath = getBundlesPath(version);
  const bundleScript = `<script nomodule src="${ bundlesPath }/${ config.bundleName }"></script>`;
  const bundleESModulesScript = `<script type="module" src="${ bundlesPath }/${ config.bundleNameESModules }"></script>`;
  // Babel standalone needs the polyfills of the bundle when it loads, so each copy follows its bundle: with modules,
  // the bundle is a deferred module and Babel the module right after it, ahead of the site scripts in document order
  const babelESModulesScript = '<script type="module" src="./babel.min.js"></script>';
  const babelScript = '<script nomodule src="./babel.min.js"></script>';
  const playgroundContent = await readFile(`${ config.srcDir }playground.html`, 'utf8');
  const versionsMenu = await buildVersionsMenu(versions, version.path, 'playground');
  let playground = template.replace('{content}', playgroundContent);
  playground = playground.replace('{base}', BASE);
  playground = playground.replace('{title}', 'Playground - ');
  playground = playground.replace('{core-js-bundle}', bundleScript);
  playground = playground.replace('{core-js-bundle-esmodules}', bundleESModulesScript + babelESModulesScript);
  playground = playground.replace('{babel-script}', babelScript);
  const playgroundWithVersion = playground.replace('{versions-menu}', versionsMenu);
  const playgroundFilePath = path.join(config.resultDir, version.path, 'playground.html');

  if (version.default) {
    const defaultPlaygroundPath = path.join(config.resultDir, 'playground.html');
    await writeFile(defaultPlaygroundPath, playgroundWithVersion, 'utf8');
    echo(chalk.green(`File created: ${ defaultPlaygroundPath }`));
  } else {
    await outputFile(playgroundFilePath, playgroundWithVersion, 'utf8');
    echo(chalk.green(`File created: ${ playgroundFilePath }`));
  }
}

async function getPageSources(versions) {
  const sources = new Map();
  for (const mdPath of await getAllMdFiles(config.docsDir)) {
    sources.set(mdPath.slice(config.docsDir.length, -3), mdPath);
  }
  for (const version of versions) {
    const playground = sources.get(version.default ? 'playground' : `${ version.path }/playground`);
    if (playground) throw new Error(`${ playground } conflicts with the generated playground`);
    // Render each docs index from its first menu page so its own anchors use the directory URL.
    if (version.default && versions.length > 1) continue;
    const prefix = docsVersionPath(version.path);
    const { firstUrl } = await getDocsMenu(version.path);
    const url = firstUrl.replace('{docs-version}/', prefix);
    const source = getPage(sources, url);
    if (!source) throw new Error(`Documentation page not found: ${ url }`);
    const index = `${ prefix }docs/index`;
    const own = sources.get(index);
    if (own && own !== source) throw new Error(`Expected ${ own } to be the first page of the docs menu, got ${ source }`);
    sources.set(index, source);
  }
  return sources;
}

async function getVersions() {
  if (BRANCH) {
    return [{
      branch: BRANCH,
      default: true,
      label: BRANCH,
      path: BRANCH,
    }];
  }

  const versions = await readJson(config.versionsFile);
  echo(chalk.green('Got versions from file'));

  return expandVersionsConfig(versions);
}

async function build(versions) {
  const template = await readFile(config.templatePath, 'utf8');
  await buildBlogMenu();
  const [defaultVersion] = versions;
  const bundlesPath = getBundlesPath(defaultVersion);
  const bundleScript = `<script nomodule src="${ bundlesPath }/${ config.bundleName }"></script>`;
  const bundleESModulesScript = `<script type="module" src="${ bundlesPath }/${ config.bundleNameESModules }"></script>`;

  let currentVersion = '';
  let docsMenu = '';
  let versionsMenu = '';
  const pages = new Map();
  for (const [page, mdPath] of await getPageSources(versions)) {
    const content = utf8.decode(await readFile(mdPath));
    const docsVersion = versions.find(v => page.startsWith(`${ docsVersionPath(v.path) }docs/`));
    const version = docsVersion?.path ?? DEFAULT_VERSION;
    if (currentVersion !== version) {
      currentVersion = version;
      docsMenu = (await getDocsMenu(currentVersion)).html;
      versionsMenu = await buildVersionsMenu(versions, currentVersion, 'docs/');
    }

    pagePath = page === 'index' ? '' : page.replace(/\/index$/, '/');
    pageMenu = docsVersion || page.startsWith('docs/') ? docsMenu : page.startsWith('blog/') ? blogMenuCache : undefined;
    const parser = pageMenu !== undefined || page === 'changelog' ? markedWithContents : marked;
    const body = parser.parse(content);
    const title = stripTags(getTitle());
    const headings = new Set(getHeadingList().map(({ id }) => id));
    const anchors = new Set();
    collectAnchors(parseFragment(body), headings, anchors);
    const htmlContent = parser === markedWithContents ? buildMenus(body) : body;

    let resultHtml = template.replace('{content}', htmlContent.replaceAll('$', '&#36;'));

    resultHtml = resultHtml.replace('{title}', () => title ? `${ title } - ` : '');
    resultHtml = resultHtml.replace('{base}', BASE);
    resultHtml = resultHtml.replace('{core-js-bundle}', bundleScript);
    resultHtml = resultHtml.replace('{core-js-bundle-esmodules}', bundleESModulesScript);
    resultHtml = resultHtml.replaceAll('{versions-menu}', versionsMenu);
    resultHtml = resultHtml.replaceAll('{docs-version}/', docsVersionPath(currentVersion));
    pages.set(page, { html: resultHtml, headings, anchors });
  }

  for (const [page, { html }] of pages) {
    const htmlFilePath = path.join(config.resultDir, `${ page }.html`);
    const resultHtml = resolveHeadingLinks(html, pages);
    await outputFile(htmlFilePath, resultHtml, 'utf8');
    echo(chalk.green(`File created: ${ htmlFilePath }`));
  }

  await buildPlaygrounds(template, versions);
}

await build(VERSIONS);
