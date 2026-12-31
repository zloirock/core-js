import { html, parse } from 'parse5';
import config from './config/config.mjs';

const files = new Set(await glob('**', { cwd: config.resultDir, dot: true }));
const pages = new Map();
const defaultVersions = new Set();
const errors = new Map();

// HTML `<link>` types whose target can be an HTML page without `.html`; `alternate stylesheet` fails `.every()`.
const PAGE_LINK_RELS = new Set([
  'alternate',
  'author',
  'canonical',
  'help',
  'license',
  'next',
  'prefetch',
  'prev',
  'privacy-policy',
  'search',
  'terms-of-service',
]);

// A broken menu or asset can produce the same error on every page.
function report(location, message) {
  if (!errors.has(message)) errors.set(message, new Set());
  errors.get(message).add(location);
}

function collect(node, page, main = false, menu = false) {
  if (node.attrs) {
    const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
    const classes = attrs.class?.split(/\s+/);
    const location = `${ page.file }:${ node.sourceCodeLocation?.startLine }`;
    if (node.tagName === 'base') page.bases.push(attrs.href);
    if (attrs.id !== undefined) {
      if (page.ids.has(attrs.id)) report(location, `Duplicate id "${ attrs.id }"`);
      else page.ids.set(attrs.id, node.namespaceURI);
    }
    if (node.tagName === 'a' && attrs.name) page.names.add(attrs.name);
    if (classes?.includes('with-docs-version')) defaultVersions.add(attrs['data-default-version']);

    if (node.tagName === 'main') main = true;
    if (attrs.id === 'docs-links') menu = true;
    // The version switcher deliberately links across versions; a `<link>` is neither a menu item nor navigation.
    if (classes?.includes('versions-menu') || node.tagName === 'link') main = menu = false;
    const rels = node.tagName === 'link' ? attrs.rel?.toLowerCase().split(/[\t\n\f\r ]+/).filter(Boolean) : null;
    for (const { name, value } of node.attrs) {
      const object = name === 'data' && node.tagName === 'object';
      if (object || name === 'href' && node.tagName !== 'base' || name === 'src' || name === 'data-src' || name === 'poster') {
        const link = name === { a: 'href', area: 'href', iframe: 'src' }[node.tagName]
          || ((object || name === 'href' && rels?.length > 0 && rels.every(rel => PAGE_LINK_RELS.has(rel)))
            && /^\s*(?:$|text\/html\s*(?:;|$))/i.test(attrs.type ?? ''));
        // SVG element references stay in this document even when <base> points elsewhere.
        const local = name === 'href' && value.startsWith('#') && node.namespaceURI === html.NS.SVG
          && !['a', 'image', 'script'].includes(node.tagName);
        page.links.push({ location, value, link, local, menu: menu && !object, main });
      } else if (name === 'srcset' || name === 'imagesrcset') {
        // as in HTML, an address ends at ASCII whitespace and can contain commas, a descriptor goes after it up to a comma
        for (const { groups } of value.matchAll(/(?<url>[^\t\n\f\r ,](?:[^\t\n\f\r ]*[^\t\n\f\r ,])?)(?:[\t\n\f\r ][^,]*)?/g)) {
          page.links.push({ location, value: groups.url, link: false, menu, main });
        }
      }
    }
  }
  if (node.childNodes) for (const child of node.childNodes) collect(child, page, main, menu);
}

for (const file of files) {
  if (!file.endsWith('.html')) continue;
  const page = { file, bases: [], ids: new Map(), names: new Set(), links: [], menu: new Set() };
  const source = await fs.readFile(path.join(config.resultDir, file), 'utf8');
  // with scripts enabled, the content of `noscript` is just text
  collect(parse(source, { sourceCodeLocationInfo: true, scriptingEnabled: false }), page);
  pages.set(file, page);
}

const root = pages.get('index.html')?.bases[0];
if (!root?.startsWith('/') || root.startsWith('//') || !root.endsWith('/')) throw new Error('Missing or invalid base in index.html');
const [defaultVersion] = defaultVersions;
if (defaultVersions.size !== 1 || defaultVersion === undefined) throw new Error('Missing or inconsistent default docs version');
// `docs` is a reserved version path, so a leading `docs/` is always the section itself.
const docsSection = /^(?:[^/]+\/)??docs\//;
// Resolve under a directory even when the site is served at "/". At the root, URL would silently clamp "../".
const base = new URL('https://build.invalid/__base__/');

function checkLink(page, { location, value, link, local, menu, main }) {
  const url = URL.parse(value, base);
  if (!url || !value.trim() || value.includes('{docs-version}')) return report(location, `Invalid URL: ${ value }`);
  if (url.origin !== base.origin) return;
  if (!url.pathname.startsWith(base.pathname)) return report(location, `Outside site base: ${ value }`);

  let target, fragment;
  try {
    target = decodeURIComponent(url.pathname.slice(base.pathname.length));
    fragment = decodeURIComponent(url.hash.slice(1));
  } catch {
    return report(location, `Invalid URL encoding: ${ value }`);
  }

  if (local) {
    if (!fragment || page.ids.get(fragment) !== html.NS.SVG) report(location, `Missing SVG element: ${ value }`);
    return;
  }

  if (link) {
    const section = page.file.match(docsSection)?.[0];
    if (main && section && docsSection.test(`${ target }/`) && !`${ target }/`.startsWith(section)) {
      report(location, `Expected a link within ${ section }: ${ value }`);
    }
    // Deployment creates the unversioned docs symlink only after it copies this build.
    if (defaultVersion && (target === 'docs' || target.startsWith('docs/'))) target = `${ defaultVersion }/${ target }`;
    if (!target || target.endsWith('/')) target += 'index.html';
    else if (!files.has(target)) target += pages.has(`${ target }.html`) ? '.html' : '/index.html';

    // The root playground runs the default version. Only a version directory has its own docs index.
    const playground = main && section && defaultVersion && target.match(/^(?:(?<version>[^/]+)\/)?playground\.html$/);
    if (playground) {
      const docs = `${ playground.groups.version ?? defaultVersion }/docs/`;
      if (docs !== section && pages.has(`${ docs }index.html`)) {
        report(location, `Expected the playground for ${ section }: ${ value }`);
      }
    }

    if (menu) {
      // The docs index is either the first menu page or a generated copy of it.
      if (page.menu.has(target) || (section && page.menu.size && target === `${ section }index.html`)) {
        report(location, `Duplicate menu entry: ${ value }`);
      }
      page.menu.add(target);
      if (!pages.has(target)) return report(location, `Missing menu page: ${ value }`);
    }
  }
  if (!files.has(target)) return report(location, `Missing file: ${ value }`);
  const destination = pages.get(target);
  if (fragment && destination && !destination.ids.has(fragment) && !destination.names.has(fragment) && fragment.toLowerCase() !== 'top') {
    // the editor of the playground reads the fragment as parameters
    if (destination.ids.has('code-input') && new URLSearchParams(url.hash.slice(1)).has('code')) return;
    report(location, `Missing anchor in ${ target }: ${ value }`);
  }
}

for (const page of pages.values()) {
  if (page.bases.length !== 1 || page.bases[0] !== root) report(page.file, `Expected one base href="${ root }"`);
  for (const link of page.links) checkLink(page, link);
}

// The index repeats the section's menu and is only listed when it is the section's own first page.
for (const { file, menu } of pages.values()) {
  const section = file.startsWith('blog/') ? 'blog/' : file.match(docsSection)?.[0];
  if (!section) continue;
  if (!menu.size) report(file, 'Empty or missing section menu');
  const index = `${ section }index.html`;
  if (file !== index && !pages.get(index)?.menu.has(file)) report(index, `Missing menu entry: ${ file }`);
}

if (errors.size) {
  const messages = Array.from(errors, ([message, locations]) => `${ message }\n  ${ [...locations].join(', ') }`);
  throw new Error(`Broken site links:\n${ messages.join('\n') }`);
}
