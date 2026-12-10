import { html, parse } from 'parse5';

// Classic script MIME types include legacy aliases.
const JAVASCRIPT_TYPE = /^(?:(?:application|text)\/(?:x-)?(?:ecma|java)script|text\/(?:javascript1\.[0-5]|jscript|livescript))$/i;

// Match common head openings and leave ambiguous markup to the parser.
const OPEN_HEAD = /^[\t\n\r ]*(?:<!doctype html>[\t\n\r ]*)?(?:<html(?:[\t\n\r ]+[\w\-:]+=(?:"[^"<]*"|'[^'<]*'|[\w-]+))*[\t\n\r ]*>[\t\n\r ]*)?<head[\t\n\r ]*>/i;
const SCRIPT_START = /<script(?=[\t\n\f\r />])/gi;
const SCRIPT_TOKEN = /[\t\n\f\r ]*(?:(?<end>\/?>)|(?<name>[^\t\n\f\r "'/<=>]+)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?<value>"[^"<]*"|'[^'<]*'|[^\t\n\f\r "'<>]+))?)/y;
const CHARACTER_REFERENCE = /&[#a-z]/i;
const FIRST_CHARSET = /[\t\n\r ]*<meta[\t\n\r ]+charset=(?:"[\w-]+"|'[\w-]+'|[\w-]+)[\t\n\r ]*\/?>/iy;

function mayHaveScript(prefix, src) {
  SCRIPT_START.lastIndex = 0;
  if (prefix.includes(src)) return SCRIPT_START.test(prefix);
  const lastAmpersand = prefix.lastIndexOf('&');
  if (lastAmpersand === -1) return false;
  while (SCRIPT_START.test(prefix) && SCRIPT_START.lastIndex <= lastAmpersand) {
    SCRIPT_TOKEN.lastIndex = SCRIPT_START.lastIndex;
    let token;
    while ((token = SCRIPT_TOKEN.exec(prefix)) && !token.groups.end) {
      const { name, value } = token.groups;
      if (name.toLowerCase() === 'src' && value && CHARACTER_REFERENCE.test(value)) return true;
    }
    // Hand unfamiliar syntax to the parser, including '<' inside an attribute value.
    if (!token) return true;
    SCRIPT_START.lastIndex = SCRIPT_TOKEN.lastIndex;
  }
  return false;
}

function simpleInsertionPoint(prefix, src) {
  const opening = OPEN_HEAD.exec(prefix);
  if (!opening) {
    if (!/<(?:!doctype|head|html|meta|script)\b/i.test(prefix)) return { at: 0 };
    return undefined;
  }
  const headEnd = opening[0].length;
  FIRST_CHARSET.lastIndex = headEnd;
  let at = headEnd;
  if (FIRST_CHARSET.test(prefix)) at = FIRST_CHARSET.lastIndex;
  else if (/<meta[\t\n\f\r />]/i.test(prefix) && /charset|http-equiv/i.test(prefix)) return undefined;

  if (prefix.startsWith(`<script src="${ src }"></script>`, at) && !/[\r"&]/.test(src)) return null;
  if (mayHaveScript(prefix, src)) return undefined;
  return { at };
}

// Source offsets preserve the original markup. Template contents are separate fragments.
function insertionPoint(prefix, src, parseHTML) {
  const simple = simpleInsertionPoint(prefix, src);
  if (simple !== undefined) return simple;

  const document = parseHTML(prefix, { sourceCodeLocationInfo: true });
  let headEnd, htmlEnd, doctypeEnd, firstScript, firstExecutable, charsetEnd, installed;
  const pending = [document];
  while (pending.length) {
    const node = pending.pop();
    const location = node.sourceCodeLocation;
    if (node.nodeName === '#documentType') doctypeEnd = location.endOffset;
    if (location?.startTag && node.namespaceURI === html.NS.HTML) {
      const { startOffset, endOffset } = location.startTag;
      switch (node.tagName) {
        case 'head':
          headEnd = endOffset;
          break;
        case 'html':
          htmlEnd = endOffset;
          break;
        case 'meta': {
          const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
          if (attrs.charset || (attrs['http-equiv']?.toLowerCase() === 'content-type' && /charset\s*=/i.test(attrs.content))) {
            charsetEnd = Math.min(charsetEnd ?? Infinity, endOffset);
          }

          break;
        }
        case 'script': {
          firstScript = Math.min(firstScript ?? Infinity, startOffset);
          const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]));
          const type = (attrs.type ?? (attrs.language ? `text/${ attrs.language }` : '')).trim();
          const classic = !type || JAVASCRIPT_TYPE.test(type);
          if (classic || type.toLowerCase() === 'module') firstExecutable = Math.min(firstExecutable ?? Infinity, startOffset);
          if (attrs.src === src && classic
            && attrs.async === undefined && attrs.defer === undefined && attrs.nomodule === undefined
            && (!installed || startOffset < installed.startOffset)) installed = location;

          break;
        }
      // No default
      }
    }
    for (const child of node.childNodes ?? []) pending.push(child);
  }

  if (installed && installed.startOffset === firstExecutable) return null;
  const at = charsetEnd !== undefined && charsetEnd <= (firstScript ?? Infinity)
    ? charsetEnd : headEnd ?? htmlEnd ?? doctypeEnd ?? firstScript ?? 0;
  return { at: Math.min(at, firstScript ?? Infinity), installed };
}

function scriptSources(policy) {
  const directives = policy.split(';').map(directive => directive.trim());
  const relevant = directives.find(directive => /^script-src-elem(?:\s|$)/i.test(directive))
    ?? directives.find(directive => /^script-src(?:\s|$)/i.test(directive))
    ?? directives.find(directive => /^default-src(?:\s|$)/i.test(directive));
  return relevant?.split(/\s+/).slice(1);
}

function scriptPolicy(csp) {
  if (!csp) return { nonce: null, blocked: false };
  let commonNonces;
  let isBlocked = false;

  // Repeated fields and a comma-separated field both carry independently enforced policies.
  for (const policy of String(csp).split(',')) {
    const sources = scriptSources(policy);
    if (!sources) continue;
    if (!sources.length || (sources.length === 1 && sources[0].toLowerCase() === "'none'")) return null;

    const nonces = new Set();
    for (const source of sources) {
      const nonce = /^'nonce-(?<value>[\w+\-/]+={0,2})'$/i.exec(source)?.groups.value;
      if (nonce) nonces.add(nonce);
    }
    if (nonces.size) {
      commonNonces = commonNonces === undefined ? nonces : commonNonces.intersection(nonces);
    } else {
      const hasWebSource = sources.some(source => /^(?:'self'$|\*$|https?:)/i.test(source));
      if (!hasWebSource || sources.some(source => source.toLowerCase() === "'strict-dynamic'")) isBlocked = true;
    }
  }

  const [nonce = null] = commonNonces ?? [];
  return { nonce, blocked: isBlocked || commonNonces?.size === 0 };
}

const renderWithPolicy = new WeakMap();

export function prepareDocumentScriptTag(scriptTag, csp) {
  if (!csp) return scriptTag;
  const value = String(csp);
  const policy = scriptPolicy(value);
  if (policy === null) return null;

  const insert = renderWithPolicy.get(scriptTag);
  if (!insert) return scriptTag;
  // srcFor can change the response policy before the tag is rendered.
  return (prefix, options) => String(options.csp) === value
    ? insert(prefix, options.src, policy)
    : scriptTag(prefix, options);
}

export default function createScriptTag({ warn, parseHTML = parse }) {
  function insert(prefix, src, { nonce, blocked }) {
    const point = insertionPoint(prefix, src, parseHTML);
    if (point === null) return prefix;
    const { at, installed } = point;
    if (installed) {
      const { startOffset, startTag, endTag } = installed;
      // Move the original tag with its attributes. If the prefix ends inside the script,
      // keep the remaining bytes in a raw-text element.
      const tag = endTag ? prefix.slice(startOffset, endTag.endOffset)
        : `${ prefix.slice(startOffset, startTag.endOffset) }</script>`;
      const rest = endTag ? prefix.slice(endTag.endOffset)
        : `<script type="application/octet-stream">${ prefix.slice(startTag.endOffset) }`;
      return prefix.slice(0, at) + tag + prefix.slice(at, startOffset) + rest;
    }

    if (blocked) {
      warn('script-tag:csp', 'the page CSP may block the polyfill tag - allow the bundle origin, '
        + 'use a shared nonce or render a matching script tag permitted by the page policies');
    }

    const escapedSrc = src.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    const tag = `<script src="${ escapedSrc }"${ nonce === null ? '' : ` nonce="${ nonce }"` }></script>`;

    return prefix.slice(0, at) + tag + prefix.slice(at);
  }

  function scriptTag(prefix, { src, csp }) {
    const policy = scriptPolicy(csp);
    if (policy === null) return prefix;
    return prefix.startsWith('\uFEFF')
      ? `\uFEFF${ insert(prefix.slice(1), src, policy) }`
      : insert(prefix, src, policy);
  }

  renderWithPolicy.set(scriptTag, insert);
  return scriptTag;
}
