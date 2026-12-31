// core-js modules require each other by relative path, so every dependency runs in the same realm.
import { equal, notEqual } from 'node:assert/strict';
import { createContext, runInContext } from 'node:vm';

function loadCoreJS(context, file, cache) {
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} };
  cache.set(file, module);
  // eslint-disable-next-line node/no-sync -- a `require` is synchronous, and so is the loader standing in for it
  const wrapper = runInContext(`(function (exports, require, module) {${ fs.readFileSync(file, 'utf8') }\n})`, context, { filename: file });
  wrapper(module.exports, id => {
    const base = path.resolve(path.dirname(file), id);
    // eslint-disable-next-line node/no-sync -- resolved inside the same synchronous `require`
    return loadCoreJS(context, fs.existsSync(`${ base }.js`) ? `${ base }.js` : `${ base }/index.js`, cache);
  }, module);
  return module.exports;
}

const { globals, statics } = await fs.readJson('packages/core-js-compat/built-in-definitions.json');
const OBJECT_WRAPPERS = new Set([
  'freeze',
  'getOwnPropertyDescriptor',
  'getOwnPropertyNames',
  'getOwnPropertySymbols',
  'getPrototypeOf',
  'isExtensible',
  'isFrozen',
  'isSealed',
  'keys',
  'preventExtensions',
  'seal',
]);

function entryFile(definition) {
  return `${ path.resolve('packages/core-js/full', definition.global.dependencies[0]) }.js`;
}

// Force just the static under test. Other entries can depend on its native implementation.
export function staticRealm(owner, method, mode) {
  const context = createContext(mode === 'native' && owner === 'URL' ? { URL } : undefined);
  if (mode === 'native') return runInContext(`typeof globalThis.${ owner }?.${ method }`, context) === 'function' ? context : null;
  const definition = statics[owner]?.[method];
  if (!definition?.global) return null;
  const cache = new Map();
  if (runInContext(`typeof globalThis.${ owner }`, context) === 'undefined') {
    // Node 22 lacks Float16Array. core-js supplies typed array methods but no Float16Array constructor.
    if (owner === 'Float16Array') return null;
    loadCoreJS(context, entryFile(globals[owner]), cache);
  }
  const name = `${ owner }.${ method }`;
  const native = runInContext(name, context);
  if (owner === 'Object' && OBJECT_WRAPPERS.has(method)) {
    // These polyfills wrap a native that rejects primitives. Deleting it would break the wrapper itself.
    runInContext(`var original = ${ name };
      ${ name } = function (it) {
        if (it !== Object(it)) throw new TypeError();
        return original.apply(this, arguments);
      };`, context);
  } else if (name === 'JSON.stringify') {
    // The raw JSON polyfill delegates serialization to the original stringify.
    runInContext('delete JSON.rawJSON', context);
  } else if (owner === 'Number' && (method === 'parseFloat' || method === 'parseInt')) {
    // Both statics alias the global parser. Older parsers skip U+180E as whitespace.
    runInContext(`var original = ${ method };
      ${ method } = function (it) { return it === '\u180E1' ? 1 : original.apply(this, arguments); };
      ${ name } = ${ method };`, context);
  } else {
    // Error subclasses and typed arrays inherit their statics.
    runInContext(`for (var o = ${ owner }; o && o !== Function.prototype; o = Object.getPrototypeOf(o)) delete o.${ method };`, context);
  }
  const before = runInContext(name, context);
  loadCoreJS(context, entryFile(definition), cache);
  const installed = runInContext(name, context);
  equal(typeof installed, 'function', name);
  notEqual(installed, native, name);
  notEqual(installed, before, name);
  return context;
}

export { runInContext };
