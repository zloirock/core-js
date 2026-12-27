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

let initialized = false;
function init() {
  if (initialized) return;
  initialized = true;

  const codeInput = document.querySelector('#code-input');
  const codeOutput = document.querySelector('#code-output');
  const runButtons = document.querySelectorAll('.run-button');
  const linkButtons = document.querySelectorAll('.link-button');
  const resultBlock = document.querySelector('.result');
  const backLinkBlock = document.querySelector('.back-link');
  const backLink = document.querySelector('.back-link a');
  const tooltip = document.querySelector('#tooltip');
  const tooltipText = document.querySelector('#tooltip-text');

  if (!codeInput) return;

  Babel.registerPlugin('playground-plugin', babel => {
    const { types: t } = babel;
    return {
      visitor: {
        ExpressionStatement(path) {
          const { expression, trailingComments } = path.node;
          if (trailingComments?.[0]?.value.startsWith(' =>')) {
            if (
              t.isCallExpression(expression) &&
              t.isMemberExpression(expression.callee) &&
              expression.callee.object.name === 'console'
            ) return;
            path.replaceWith(
              t.callExpression(
                t.memberExpression(t.identifier('console'), t.identifier('log')),
                [t.clone(expression)],
              ),
            );
          }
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

  function runCode(code) {
    // Formatting a value can run a getter that starts another run. Each console writes to its own node.
    const output = document.createElement('div');
    resultBlock.textContent = '';
    resultBlock.appendChild(output);
    function writeResult(text, type) {
      if (!output.parentNode) return;
      const line = document.createElement('div');
      line.className = `console ${ type }`;
      // the color alone does not tell the level of a message
      line.textContent = `${ type === 'log' ? '' : `${ type }: ` }${ serializeLog(text) }`;
      output.appendChild(line);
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

    try {
      code = Babel.transform(code, { plugins: ['playground-plugin'] }).code;
      code = Babel.transform(`(async function () { ${ code } \n})().catch(console.error)`, {
        presets: ['env'],
        targets: 'IE 11, Chrome>=38, Safari>=7.1, FF>=15',
      }).code;
      // eslint-disable-next-line no-new-func -- it's needed to run code with monkey-patched console
      const executeCode = new Function('console', `'use strict';\n${ code }`);
      executeCode(console);
    } catch (error) {
      writeResult(error, 'error');
    }
  }

  function serializeLog(value, visited = new WeakSet()) {
    if (typeof value == 'string') return JSON.stringify(value);
    if (typeof value == 'function') return `[Function ${ value.name || 'anonymous' }]`;
    if (typeof value == 'bigint') return `${ value }n`;
    if (Object.is(value, -0)) return '-0';
    // Babel's typeof transform treats polyfilled Symbol objects as primitives.
    if (Object(value) !== value) return String(value);

    if (value instanceof Promise) {
      return 'Promise { <value> }';
    }

    if (value instanceof ArrayBuffer) {
      return `ArrayBuffer(${ value.byteLength })`;
    }

    if (ArrayBuffer.isView(value)) {
      const type = Object.getPrototypeOf(value).constructor.name;
      try {
        if (value instanceof DataView) return `DataView(${ value.byteLength })`;
        const objFormat = Array.from(value, (v, i) => `"${ i }": ${ serializeLog(v, visited) }`);
        return `${ type } { ${ objFormat.join(', ') } }`;
      } catch {
        // The buffer may have been detached or shrunk.
        return `${ type } { <unavailable> }`;
      }
    }

    if (globalThis.Blob && value instanceof Blob) {
      return `Blob { size: ${ value.size }, type: "${ value.type }" }`;
    }

    if (Error.isError(value)) {
      return `${ value.name || 'Error' }: ${ value.message }`;
    }

    if (value instanceof Date) {
      return `Date "${ String(value) }"`;
    }

    if (value instanceof RegExp) {
      return `RegExp ${ String(value) }`;
    }

    if (visited.has(value)) return '[Circular]';

    visited.add(value);

    try {
      if (value instanceof Set) {
        const arr = Array.from(value, v => serializeLog(v, visited));
        return `Set { ${ arr.join(', ') } }`;
      }

      if (value instanceof Map) {
        const arr = Array.from(
          value,
          ([k, v]) => `${ serializeLog(k, visited) } => ${ serializeLog(v, visited) }`,
        );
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
        const displayKey = Object(k) instanceof Symbol ? `[${ String(k) }]` : k;
        let item;
        try {
          item = value[k];
        } catch {
          return `${ displayKey }: <unavailable>`;
        }
        return `${ displayKey }: ${ serializeLog(item, visited) }`;
      });

      if (prototype === Object.prototype || prototype === null) return `{ ${ props.join(', ') } }`;

      // eslint-disable-next-line es/no-bigint -- skip BigInt if unavailable
      const wrapper = [Boolean, Number, String, Symbol, globalThis.BigInt]
        .find(C => typeof C == 'function' && value instanceof C);
      if (wrapper) {
        try {
          const primitive = wrapper.prototype.valueOf.call(value);
          // A polyfilled symbol is its own wrapper.
          props.unshift(primitive === value ? `Symbol(${ value.description ?? '' })` : serializeLog(primitive));
        } catch { /* inheriting the prototype alone does not give an object a primitive value */ }
      }
      return `${ prototype.constructor?.name ?? 'Object' } { ${ props.join(', ') } }`;
    } finally {
      visited.delete(value);
    }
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
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.classList.add('copy-fallback');
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      try {
        if (!document.execCommand('copy')) {
          throw new Error('Copy command was unsuccessful');
        }
      } finally {
        document.body.removeChild(textArea);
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
    popper = createPopper(element, tooltip, { placement: 'bottom' });
    tooltipTimer = setTimeout(() => {
      tooltip.removeAttribute('data-show');
      // Keep the fading tooltip in place without extending the page or tracking its anchor while hidden.
      popper.setOptions({ strategy: 'fixed', modifiers: [{ name: 'eventListeners', enabled: false }] });
    }, 3000);
  }

  function getPageParams() {
    // Firefox < 41 already decodes location.hash.
    return new URLSearchParams(location.href.replace(/^[^#]*#?/, ''));
  }

  function setPageParams(params) {
    // A bare hash would be resolved against <base>.
    const hash = String(params);
    history.replaceState(history.state, '', location.href.split('#', 1)[0] + (hash ? `#${ hash }` : ''));
  }

  // Back restores this tab's draft, which may differ from storage.
  let draft = getStoredItem('code') || defaultCode;
  let lastSaved = codeInput.value;

  function saveDraft() {
    const code = codeInput.value;
    if (code !== lastSaved && setStoredItem('code', code)) lastSaved = code;
    return code === lastSaved;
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
    saveDraft();
    codeInput.value = getPageParams().get('code') ?? draft;
    lastSaved = codeInput.value;
    updateEditor();
  }

  loadCode();
  setInterval(saveDraft, 2000);
  window.addEventListener('pagehide', saveDraft);
  window.addEventListener('hashchange', loadCode);

  codeInput.addEventListener('input', () => {
    lastSaved = null; // even if the user restored the original text
    draft = codeInput.value;
    const params = getPageParams();
    if (params.has('code') && saveDraft()) {
      params.delete('code'); // reload the saved edit instead of the shared example
      setPageParams(params);
    }
    updateEditor();
  });

  codeInput.addEventListener('scroll', () => {
    codeOutput.scrollTop = codeInput.scrollTop;
    codeOutput.scrollLeft = codeInput.scrollLeft;
  });

  runButtons.forEach(runButton => {
    runButton.addEventListener('click', e => {
      e.preventDefault();
      runCode(codeInput.value);
      if (!elementInViewport(resultBlock)) scrollToElement(resultBlock);
    });
  });

  linkButtons.forEach(linkButton => {
    linkButton.addEventListener('click', e => {
      e.preventDefault();
      const pageParams = getPageParams();
      pageParams.set('code', codeInput.value);
      setPageParams(pageParams);
      const copy = copyToClipboard(String(location));
      latestCopy = copy;
      copy.then(() => {
        showTooltip(copy, linkButton, 'Link copied');
      }).catch(() => {
        showTooltip(copy, linkButton, 'Can\'t copy link. Please copy the link manually');
      });
    });
  });

  if (document.referrer !== '') {
    backLinkBlock.classList.add('active');
    // a tab opened by a link starts with this entry, nothing is before it, also after a return to it; without the
    // address, old Safari would keep the one of `<base>` in it
    if (history.length === 1) history.replaceState('first', '', location.href);
    backLink.addEventListener('click', e => {
      e.preventDefault();
      if (history.state === 'first') location.href = document.referrer;
      else history.back();
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
