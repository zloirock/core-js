/* global Babel, getStoredItem, setStoredItem -- globals from the page */
import hljs from 'highlight.js/lib/core';
import javascript from 'highlight.js/lib/languages/javascript';
import { createPopper } from '@popperjs/core';
import scrollToElement from './scroll-to.js';

hljs.registerLanguage('javascript', javascript);

const defaultCode = `import 'core-js/actual';

await Promise.try(() => 42); // => 42

new Set([1, 2, 3]).union(new Set([3, 4, 5])); // => Set { 1, 2, 3, 4, 5 }

[3, 1, 2].toSorted(); // => [1, 2, 3]

Math.sumPrecise([1e20, 0.1, -1e20]); // => 0.1

Iterator.concat([1, 2], function * (i) { while (true) yield i++; }(3))
  .drop(1).take(5)
  .filter(it => it % 2)
  .map(it => it ** 2)
  .toArray(); // => [9, 25]

structuredClone(new Set([1, 2, 3])); // => Set { 1, 2, 3 }`;

const wrappers = new Set(['Boolean', 'Number', 'String', 'Symbol', 'BigInt']);
const builtIns = ['Promise', 'ArrayBuffer', 'DataView', 'Blob', 'File', 'Date', 'RegExp', 'Set', 'Map', ...wrappers];

let initialized = false;
function init() {
  if (initialized) return;
  initialized = true;

  const codeInput = document.querySelector('#code-input');
  const codeOutput = document.querySelector('#code-output');
  const runButtons = document.querySelectorAll('.run-button');
  const linkButtons = document.querySelectorAll('.link-button');
  const resultBlock = document.querySelector('.result');
  const tooltip = document.querySelector('#tooltip');
  const tooltipText = document.querySelector('#tooltip-text');
  const copyStatus = document.querySelector('#copy-status');

  if (!codeInput) return;

  Babel.registerPlugin('playground-plugin', babel => {
    const { types: t } = babel;
    function hasMarker(node) {
      return node.trailingComments?.some(comment => comment.value.startsWith(' =>'));
    }

    function print(file, value) {
      return t.callExpression(t.memberExpression(t.identifier(file.metadata.output), t.identifier('log')), [value]);
    }

    return {
      pre(file) {
        // A local binding named console in the example must not capture the generated calls.
        file.metadata.output = file.scope.generateUid('output');
      },
      visitor: {
        'Program|BlockStatement'({ node }, { file }) {
          // Print marked strings after the entire directive prologue, keeping 'use strict' effective.
          if (!node.directives?.length) return;
          const statements = node.directives.filter(it => hasMarker(it) || hasMarker(it.value))
            .map(it => t.expressionStatement(print(file, t.stringLiteral(it.value.extra.expressionValue))));
          node.body.unshift(...statements);
        },
        ExpressionStatement(path, { file }) {
          const { node } = path;
          const { expression } = node;
          // Before a semicolon the marker can belong to the expression, after it to an enclosing if or loop.
          let marked = hasMarker(expression);
          for (let current = path; !marked && current && current.node.end === node.end; current = current.parentPath) {
            marked = hasMarker(current.node);
          }
          if (!marked) return;
          if (
            (t.isCallExpression(expression) || t.isOptionalCallExpression(expression)) &&
            (t.isMemberExpression(expression.callee) || t.isOptionalMemberExpression(expression.callee)) &&
            t.isIdentifier(expression.callee.object, { name: 'console' }) &&
            !path.scope.getBinding('console')
          ) return;
          node.expression = print(file, expression);
        },
        ImportDeclaration(path) {
          const { node } = path;
          if (!node.specifiers.length && /^core-js(?:\/|$)/.test(node.source.value)) {
            path.remove();
          }
        },
      },
    };
  });

  let activeConsole;
  function runCode(code) {
    function writeResult(value, type) {
      if (console !== activeConsole) return;
      let text;
      try {
        text = serializeLog(value);
      } catch {
        text = '<unavailable>';
      }
      // Formatting a value can run a getter that starts another run.
      if (console !== activeConsole) return;
      const line = document.createElement('div');
      line.className = `console ${ type }`;
      // the color alone does not tell the level of a message
      line.textContent = type === 'log' ? text : `${ type }: ${ text }`;
      resultBlock.appendChild(line);
    }

    const origConsole = globalThis.console;
    const console = {
      log: (...args) => {
        args.forEach(arg => { writeResult(arg, 'log'); });
        origConsole.log(...args);
      },
      warn: (...args) => {
        args.forEach(arg => { writeResult(arg, 'warn'); });
        origConsole.warn(...args);
      },
      error: (...args) => {
        args.forEach(arg => { writeResult(arg, 'error'); });
        origConsole.error(...args);
      },
    };
    activeConsole = console;
    resultBlock.textContent = '';

    try {
      // IE 11 keeps the console methods on the prototype. They need the original receiver.
      for (let object = origConsole; object && object !== Object.prototype; object = Object.getPrototypeOf(object)) {
        for (const key of Object.getOwnPropertyNames(object)) {
          if (key in console) continue;
          const { value } = Object.getOwnPropertyDescriptor(object, key);
          if (typeof value == 'function') console[key] = value.bind(origConsole);
        }
      }
      const { code: transformed, metadata: { output } } = Babel.transform(code, { plugins: ['playground-plugin'] });
      code = Babel.transform(`(async function () { ${ transformed } \n})().catch(${ output }.error)`, {
        presets: ['env'],
        targets: 'IE 11, Chrome>=38, Safari>=7.1, FF>=15',
      }).code;
      // eslint-disable-next-line no-new-func -- it's needed to run code with monkey-patched console
      const executeCode = new Function('console', output, `'use strict';\n${ code }`);
      executeCode(console, { log: console.log, error: console.error });
    } catch (error) {
      writeResult(error, 'error');
    }
  }

  function serializeLog(value, visited = new Map()) {
    if (typeof value == 'string') return JSON.stringify(value);
    if (typeof value == 'function') return `[Function ${ value.name || 'anonymous' }]`;
    if (typeof value == 'bigint') return `${ value }n`;
    if (Object.is(value, -0)) return '-0';
    // Babel's typeof transform treats polyfilled Symbol objects as primitives.
    if (Object(value) !== value) return String(value);

    if (visited.has(value)) return visited.get(value);

    visited.set(value, '[Circular]');
    const text = serializeContents(value, visited);
    // Repeating long contents makes the output of nested shared references grow exponentially.
    if (text.length > 100) visited.set(value, '[Repeated]');
    else visited.delete(value);
    return text;
  }

  function serializeContents(value, visited) {
    const builtIn = getBuiltInName(value);
    switch (builtIn) {
      case 'Promise': return 'Promise { <value> }';
      case 'ArrayBuffer': return `ArrayBuffer(${ value.byteLength })`;
      case 'Blob':
      case 'File': return `Blob { size: ${ value.size }, type: "${ value.type }" }`;
      case 'Date': return `Date "${ String(value) }"`;
      case 'RegExp': return `RegExp ${ String(value) }`;
    }

    if (ArrayBuffer.isView(value)) {
      const type = Object.getPrototypeOf(value).constructor.name;
      try {
        if (builtIn === 'DataView') return `DataView(${ value.byteLength })`;
        const objFormat = Array.from(value, (v, i) => `"${ i }": ${ serializeLog(v, visited) }`);
        return `${ type } { ${ objFormat.join(', ') } }`;
      } catch {
        // The buffer may have been detached or shrunk.
        return `${ type } { <unavailable> }`;
      }
    }

    if (Error.isError(value)) {
      return `${ value.name || 'Error' }: ${ value.message }`;
    }

    if (builtIn === 'Set') {
      const arr = [];
      // The collections of another window lack the polyfilled iterator in Chrome 38 and `forEach` in Firefox 15.
      value.forEach?.(v => { arr.push(serializeLog(v, visited)); });
      return `Set { ${ arr.join(', ') } }`;
    }

    if (builtIn === 'Map') {
      const arr = [];
      value.forEach?.((v, k) => { arr.push(`${ serializeLog(k, visited) } => ${ serializeLog(v, visited) }`); });
      return `Map { ${ arr.join(', ') } }`;
    }

    if (Array.isArray(value)) {
      const arr = [];
      for (let i = 0, { length } = value; i < length; i++) {
        arr.push(i in value ? serializeLog(value[i], visited) : '<empty>');
      }
      return `[${ arr.join(', ') }]`;
    }

    const prototype = Object.getPrototypeOf(value);
    const keys = Reflect.ownKeys(value);
    const props = keys.map(k => {
      // eslint-disable-next-line unicorn/no-instanceof-builtins -- it's needed here
      const displayKey = Object(k) instanceof Symbol ? `[${ String(k) }]` : /^[\w$]+$/.test(k) ? k : JSON.stringify(k);
      let item;
      try {
        item = value[k];
      } catch {
        return `${ displayKey }: <unavailable>`;
      }
      return `${ displayKey }: ${ serializeLog(item, visited) }`;
    });

    if (prototype === Object.prototype || prototype === null) return `{ ${ props.join(', ') } }`;

    if (wrappers.has(builtIn)) {
      try {
        const primitive = globalThis[builtIn].prototype.valueOf.call(value);
        // A polyfilled symbol is its own wrapper.
        props.unshift(primitive === value ? `Symbol(${ value.description ?? '' })` : serializeLog(primitive));
      } catch { /* inheriting the prototype alone does not give an object a primitive value */ }
    }

    const { constructor } = isPrototype(value) ? value : prototype;
    return `${ constructor?.name || 'Object' } { ${ props.join(', ') } }`;
  }

  function getBuiltInName(value) {
    // Objects of another window fail `instanceof`. The built-in tag recognizes them, unless they define their own.
    const name = value instanceof Object || Object.hasOwn(value, Symbol.toStringTag)
      ? builtIns.find(it => globalThis[it] && value instanceof globalThis[it])
      : Object.prototype.toString.call(value).slice(8, -1);
    // The prototype of a subclass inherits from the built-in class, but is not its instance.
    return builtIns.includes(name) && !isPrototype(value) ? name : null;
  }

  function isPrototype(value) {
    // The descriptor does not run a getter.
    return Object.getOwnPropertyDescriptor(value, 'constructor')?.value?.prototype === value;
  }

  function elementInViewport(el) {
    const rect = el.getBoundingClientRect();

    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }

    // the fallback is synchronous: in a promise both ways answer alike, and its exception becomes the rejection
    return new Promise(resolve => {
      const { activeElement } = document;
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.classList.add('copy-fallback');
      document.body.appendChild(textArea);

      try {
        textArea.focus();
        textArea.select();
        if (!document.execCommand('copy')) {
          throw new Error('Copy command was unsuccessful');
        }
      } finally {
        document.body.removeChild(textArea);
        activeElement?.focus();
      }
      resolve();
    });
  }

  let latestCopy;
  let popper;
  let tooltipTimer;
  function showTooltip(copy, element, message) {
    if (copy !== latestCopy) return;
    clearTimeout(tooltipTimer);
    popper?.destroy();
    tooltipText.textContent = message;
    tooltip.setAttribute('data-show', '');
    // Let assistive technology observe the cleared status before repeating the same message.
    setTimeout(() => {
      if (copy === latestCopy) copyStatus.textContent = message;
    }, 200);
    popper = createPopper(element, tooltip, { placement: 'bottom' });
    tooltipTimer = setTimeout(() => {
      tooltip.removeAttribute('data-show');
      copyStatus.textContent = '';
      // Keep the fading tooltip in place without extending the page or tracking its anchor while hidden.
      popper.setOptions({ strategy: 'fixed', modifiers: [{ name: 'eventListeners', enabled: false }] });
    }, 3000);
  }

  function getPageParams() {
    // Firefox < 41 already decodes location.hash.
    return new URLSearchParams(location.href.replace(/^[^#]*#?/, ''));
  }

  function setPageCode(code) {
    const params = getPageParams();
    if (code === undefined) params.delete('code');
    else params.set('code', code);
    // A bare hash would be resolved against <base>.
    const hash = String(params);
    history.replaceState(history.state, '', location.href.split('#', 1)[0] + (hash ? `#${ hash }` : ''));
    editedURL = undefined;
  }

  // Back restores this tab's draft, which may differ from storage.
  let draft = getStoredItem('code') || defaultCode;
  let shown = codeInput.value;
  let saved = true;
  let editedURL;

  function saveDraft() {
    if (codeInput.value !== shown) draft = shown = codeInput.value;
    else if (saved) return;
    saved = setStoredItem('code', draft);
    if (saved && editedURL === location.href) setPageCode(); // reload the saved edit instead of the shared example
  }

  const versions = document.querySelector('.playground-versions .dropdown-block');
  const versionLinks = versions.querySelectorAll('a');
  versions.addEventListener('click', e => {
    if (e.target !== versions) document.querySelector('.playground-versions .backdrop').click();
  });

  function updateEditor() {
    const hash = `#${ new URLSearchParams({ code: codeInput.value }) }`;
    // Setting link.hash can clear long URLs in IE11.
    versionLinks.forEach(link => { link.href = link.href.split('#', 1)[0] + hash; });

    codeOutput.removeAttribute('data-highlighted');
    let val = codeInput.value;
    if (val.at(-1) === '\n') val += ' ';
    codeOutput.textContent = val;
    hljs.highlightElement(codeOutput);
  }

  function loadCode() {
    editedURL = undefined;
    saveDraft();
    codeInput.value = getPageParams().get('code') ?? draft;
    shown = codeInput.value;
    updateEditor();
  }

  loadCode();
  setInterval(saveDraft, 2000);
  window.addEventListener('pagehide', saveDraft);
  window.addEventListener('pageshow', event => {
    // With autocomplete off, Firefox can reset the form before pageshow and Safari after it.
    if (event.persisted) codeInput.defaultValue = shown;
  });
  window.addEventListener('hashchange', loadCode);

  codeInput.addEventListener('input', () => {
    shown = null; // even if the user restored the original text
    if (getPageParams().has('code')) {
      editedURL = location.href;
      saveDraft();
    }
    updateEditor();
  });
  codeInput.readOnly = false;
  // IE 11 ignores typing if the editor received focus while it was read-only.
  if (document.documentMode && document.activeElement === codeInput) {
    codeInput.blur();
    codeInput.focus();
  }

  codeInput.addEventListener('scroll', () => {
    codeOutput.scrollTop = codeInput.scrollTop;
    codeOutput.scrollLeft = codeInput.scrollLeft;
  });

  runButtons.forEach(runButton => {
    runButton.addEventListener('click', () => {
      runCode(codeInput.value);
      if (!elementInViewport(resultBlock)) scrollToElement(resultBlock);
    });
  });

  linkButtons.forEach(linkButton => {
    linkButton.addEventListener('click', () => {
      setPageCode(codeInput.value);
      copyStatus.textContent = '';
      const copy = copyToClipboard(String(location));
      latestCopy = copy;
      copy.then(() => {
        showTooltip(copy, linkButton, 'Link copied');
      }).catch(() => {
        showTooltip(copy, linkButton, 'Can\'t copy link. Please copy the link manually');
      });
    });
  });

  // The menu passes drafts too. A cleared draft is empty until a reload shows the default example.
  initBackLink(versionLinks, codeInput.value !== draft && codeInput.value !== getStoredItem('code') && getPageParams().has('code'));
}

function initBackLink(versionLinks, hasExample) {
  const { referrer } = document;
  if (!referrer) return;

  // a tab opened by a link starts with this entry, nothing is before it, also after a return to it; without the
  // address, old Safari would keep the one of `<base>` in it
  if (history.length === 1) history.replaceState('first', '', location.href);

  // An external referrer can be trimmed to just the origin. Only the history can take us back then.
  const originOnly = /^https?:\/\/[^/]+\/$/.test(referrer) && !location.href.startsWith(referrer);
  const backLinkBlock = document.querySelector('.back-link');
  let backLink = backLinkBlock.querySelector('a');
  if (originOnly) {
    if (history.state === 'first') return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'back action';
    while (backLink.firstChild) button.appendChild(backLink.firstChild);
    backLinkBlock.replaceChild(button, backLink);
    backLink = button;
  } else {
    // The referrer omits the fragment. Recover it only for links between playground versions.
    const page = referrer.split('?', 1)[0].replace(/\.html$/, '');
    const version = hasExample && [...versionLinks].find(link => link.href.startsWith(`${ page }#`));
    backLink.href = version ? referrer + version.href.slice(page.length) : referrer;
  }

  backLinkBlock.classList.add('active');
  backLink.addEventListener('click', e => {
    if (history.state === 'first' || e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.back();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
