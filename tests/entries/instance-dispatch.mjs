// Generated dispatch entries retain one inherited method read and replace only a native or missing method.
import { deepEqual, strictEqual } from 'node:assert/strict';
import { createRequire } from 'node:module';
import arrayMethod from '@core-js/pure/es/array/instance/at';
import genericMethod from '@core-js/pure/es/instance/at';
import entriesMethod from '@core-js/pure/actual/instance/entries';
import numberMethod from '@core-js/pure/es/number/instance/to-fixed';
import stringMethod from '@core-js/pure/es/string/instance/repeat';
import arrayAt from '@core-js/pure/es/array/prototype/at';
import stringAt from '@core-js/pure/es/string/prototype/at';
import arrayEntries from '@core-js/pure/actual/array/prototype/entries';
import numberToFixed from '@core-js/pure/es/number/prototype/to-fixed';
import stringRepeat from '@core-js/pure/es/string/prototype/repeat';
import { restoreProperty } from '../helpers/restore-property.cjs';

const require = createRequire(import.meta.url);

for (const [lookup, entry, key] of [
  [arrayMethod, 'es/array/instance/at', 'at'],
  [genericMethod, 'es/instance/at', 'at'],
  [entriesMethod, 'actual/instance/entries', 'entries'],
]) {
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, key);
  let reads = 0;
  function selected() { return 'held'; }
  try {
    // eslint-disable-next-line no-extend-native -- verifies the generated entry against a temporary getter
    Object.defineProperty(Array.prototype, key, {
      configurable: true,
      get() {
        reads++;
        return reads === 1 ? selected : function () { return 'later'; };
      },
    });
    strictEqual(lookup([]), selected, `${ entry } dispatch keeps the first method`);
    strictEqual(reads, 1, `${ entry } dispatch reads the inherited method once`);
  } finally {
    restoreProperty(Array.prototype, key, previous);
  }
}

const nativeCases = [
  [arrayMethod, 'es/array/instance/at', 'at', Array.prototype, arrayAt],
  [genericMethod, 'es/instance/at, array arm', 'at', Array.prototype, arrayAt, 'es/instance/at'],
  [genericMethod, 'es/instance/at, string arm', 'at', String.prototype, stringAt, 'es/instance/at'],
  [entriesMethod, 'actual/instance/entries', 'entries', Array.prototype, arrayEntries],
  [numberMethod, 'es/number/instance/to-fixed', 'toFixed', Number.prototype, numberToFixed],
  [stringMethod, 'es/string/instance/repeat', 'repeat', String.prototype, stringRepeat],
];

for (const [lookup, entry, key, prototype] of nativeCases) {
  const parent = Object.create(prototype);
  Object.defineProperty(parent, key, { value: undefined });
  const receiver = Object.create(parent);
  strictEqual(lookup(receiver), undefined, `${ entry } keeps an inherited undefined override`);
  const proxy = new Proxy(receiver, {
    getOwnPropertyDescriptor() { throw new Error('unexpected receiver descriptor trap'); },
  });
  strictEqual(lookup(proxy), undefined, `${ entry } does not inspect the receiver descriptor`);
  const previous = Object.getOwnPropertyDescriptor(prototype, key);
  try {
    delete prototype[key];
    strictEqual(typeof lookup(Object.create(prototype)), 'function', `${ entry } retains its missing-method fallback`);
  } finally {
    restoreProperty(prototype, key, previous);
  }
}

for (const [lookup, entry, key, prototype] of nativeCases) {
  const previous = Object.getOwnPropertyDescriptor(prototype, key);
  const inheritedReceiver = Object.create(prototype);
  let receiverReads = 0;
  function selected() { return 'held'; }
  try {
    Object.defineProperty(prototype, key, {
      configurable: true,
      get() {
        receiverReads++;
        return selected;
      },
    });
    strictEqual(lookup(inheritedReceiver), selected, `${ entry } keeps the accessor's method`);
    strictEqual(receiverReads, 1, `${ entry } reads the receiver method once`);
  } finally {
    restoreProperty(prototype, key, previous);
  }
}

function receiverWith(prototype, key, descriptor) {
  return Object.defineProperty(Object.create(prototype), key, descriptor);
}

// A key defined below the prototype, own or inherited, is the receiver's value, `undefined` included
function checkDefinedKeys({ lookup, entry, key, prototype, state }) {
  function own() { return 'own'; }
  let reads = 0;
  const ownUndefined = receiverWith(prototype, key, { value: undefined });
  strictEqual(lookup(ownUndefined), undefined, `${ entry } keeps an own undefined ${ state }`);
  const ownGetter = receiverWith(prototype, key, {
    get() {
      reads++;
      return undefined;
    },
  });
  strictEqual(lookup(ownGetter), undefined, `${ entry } keeps an own undefined getter ${ state }`);
  strictEqual(reads, 1, `${ entry } reads the own getter once ${ state }`);
  strictEqual(lookup(Object.create(ownUndefined)), undefined, `${ entry } keeps an inherited undefined ${ state }`);
  strictEqual(lookup(receiverWith(prototype, key, { value: own })), own, `${ entry } keeps an own method ${ state }`);
  const presenceGuarded = new Proxy(receiverWith(prototype, key, { value: own }), {
    has() { throw new Error('unexpected receiver has trap'); },
  });
  strictEqual(lookup(presenceGuarded), own, `${ entry } decides a defined method without a presence check ${ state }`);
}

for (const [lookup, entry, key, prototype, polyfill, name = entry] of nativeCases) {
  const file = require.resolve(`@core-js/pure/${ name }`);
  const cached = require.cache[file];
  const previous = Object.getOwnPropertyDescriptor(prototype, key);
  if (previous) checkDefinedKeys({ lookup, entry, key, prototype, state: 'beside a defined method' });
  try {
    // Reload just the selector so its captured method differs from the cached polyfill.
    Object.defineProperty(prototype, key, { configurable: true, value: () => 42 });
    delete require.cache[file];
    // eslint-disable-next-line import/no-dynamic-require -- reload the generated selector
    const fresh = require(file);
    strictEqual(fresh(prototype), polyfill, `${ entry } replaces the prototype method`);
    strictEqual(fresh(Object.create(prototype)), polyfill, `${ entry } replaces the captured method`);
    if (prototype !== Array.prototype) strictEqual(fresh(prototype.valueOf()), polyfill, `${ entry } replaces the method of a primitive`);
    delete prototype[key];
    strictEqual(lookup(Object.create(prototype)), polyfill, `${ entry } falls back on a missing method`);
    checkDefinedKeys({ lookup, entry, key, prototype, state: 'over a missing method' });
    const foreign = prototype === Number.prototype ? 'ab' : 1;
    strictEqual(lookup(foreign), foreign[key], `${ entry } leaves a foreign primitive to its own lookup`);
    Object.defineProperty(prototype, key, { configurable: true, value: undefined });
    strictEqual(lookup(Object.create(prototype)), polyfill, `${ entry } falls back on an undefined prototype slot`);
  } finally {
    require.cache[file] = cached;
    restoreProperty(prototype, key, previous);
  }
}

// Only selectors need the tags. Load each entry without tags supplied by earlier imports.
const pureRoot = path.dirname(require.resolve('@core-js/pure/package.json')) + path.sep;
const collections = ['DOMTokenList', 'NodeList', 'HTMLCollection'];
const families = ['instance', 'dom-collections/instance', 'dom-collections', 'dom-collections/prototype'];
const descriptors = collections.map(name => Object.getOwnPropertyDescriptor(globalThis, name));
const cachedPure = Object.entries(require.cache).filter(([file]) => file.startsWith(pureRoot));
try {
  for (const layer of ['stable', 'actual', 'full']) for (const family of families) {
    for (const [key, value] of [['entries', [0, 'abc']], ['keys', 0], ['values', 'abc'], ['forEach']]) {
      for (const name of collections) globalThis[name] = class {};
      const loaded = Object.keys(require.cache).filter(file => file.startsWith(pureRoot));
      for (const file of loaded) delete require.cache[file];
      const entry = `@core-js/pure/${ layer }/${ family }/${ key === 'forEach' ? 'for-each' : key }`;
      // eslint-disable-next-line import/no-dynamic-require -- exercise each generated entry in isolation
      const lookup = require(entry);
      const selector = family.endsWith('instance');
      deepEqual(
        collections.map(name => globalThis[name].prototype[Symbol.toStringTag]),
        selector ? ['DOMTokenList', 'NodeList', undefined] : [undefined, undefined, undefined],
        entry,
      );
      if (!selector) continue;
      ['DOMTokenList', 'NodeList'].forEach(name => {
        const list = Object.assign(new globalThis[name](), { 0: 'abc', length: 1 });
        strictEqual(key in list, false, entry);
        const method = lookup(list);
        const message = `${ entry } on ${ name }`;
        if (key === 'forEach') {
          const seen = [];
          strictEqual(method.call(list, (item, index, target) => seen.push([item, index, target === list])), undefined, message);
          deepEqual(seen, [['abc', 0, true]], message);
        } else {
          deepEqual(method.call(list).next(), { value, done: false }, message);
        }
      });
    }
  }
} finally {
  collections.forEach((name, i) => restoreProperty(globalThis, name, descriptors[i]));
  for (const file of Object.keys(require.cache)) if (file.startsWith(pureRoot)) delete require.cache[file];
  for (const [file, cached] of cachedPure) require.cache[file] = cached;
}

// A DOM collection is judged by its own chain, not by Array.prototype - either may lack the method
for (const tag of ['DOMTokenList', 'NodeList']) {
  const collection = Object.defineProperty({}, Symbol.toStringTag, { value: tag });
  const entry = `actual/instance/entries on ${ tag }`;
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, 'entries');
  strictEqual(entriesMethod(Object.create(collection)), arrayEntries, `${ entry } falls back on a missing method`);
  checkDefinedKeys({ lookup: entriesMethod, entry, key: 'entries', prototype: collection, state: 'beside a defined array method' });
  try {
    delete Array.prototype.entries;
    strictEqual(entriesMethod(Object.create(collection)), arrayEntries, `${ entry } falls back on a missing array method`);
    checkDefinedKeys({ lookup: entriesMethod, entry, key: 'entries', prototype: collection, state: 'over a missing array method' });
  } finally {
    restoreProperty(Array.prototype, 'entries', previous);
  }
}
