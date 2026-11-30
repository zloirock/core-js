// Known global names (constructors / namespaces / proxy globals)
import builtInDefinitions from '@core-js/compat/built-in-definitions' with { type: 'json' };
import knownBuiltInReturnTypes from '@core-js/compat/known-built-in-return-types' with { type: 'json' };
import { POSSIBLE_GLOBAL_OBJECTS } from '../helpers/ast-patterns.js';

export const KNOWN_FUNCTION_GLOBALS = new Set([
  ...Object.keys(knownBuiltInReturnTypes.constructors),
  ...Object.keys(knownBuiltInReturnTypes.globalMethods),
  // Abstract constructors need no return-type hint to identify their own function value.
  ...Object.entries(builtInDefinitions.globals)
    .filter(([, entry]) => entry.global?.dependencies.some(dependency => dependency.endsWith('/constructor')))
    .map(([name]) => name),
]);
export const KNOWN_NAMESPACE_GLOBALS = new Set(knownBuiltInReturnTypes.namespaces);
// every polyfillable global, from built-in-definitions. this is a DIFFERENT axis than
// known-built-in-return-types (KNOWN_FUNCTION_GLOBALS), which catalogues names by inferred return
// type and constructor entries: those include always-present built-ins (Array / Boolean / Date)
// that aren't injectable globals, but omit injectable methods with no return hint (setImmediate).
// Keep the complete injection catalogue separate from the function-value classification.
const INJECTABLE_GLOBALS = new Set(Object.keys(builtInDefinitions.globals));

// does every static the definitions list for `owner` live under its own entries (`array/from` under
// `Array`), in both flavors
function ownsItsStatics(owner, members) {
  const namespace = owner.toLowerCase();
  return Object.values(members).every(member => ['pure', 'global'].every(flavor => (member?.[flavor]?.dependencies ?? [])
    .every(entry => entry.split('/', 1)[0].replaceAll('-', '') === namespace)));
}

// the globals core-js extends in place and ships no replacement of: no pure flavor - no definition at all
// (`Array`), or a global module patching the engine's own (`Number`, `RegExp`, `Error`) - and every static of
// one lives under its own entries (`ownsItsStatics`), installed on the engine's own global, which every engine
// core-js supports therefore carries. `WebAssembly` is not one: its statics come from the `Error` constructors'
// entries, which wrap them only where it exists; nor are the typed arrays but `Uint8Array`, whose statics
// live under the shared `typed-array` entries
export const NATIVE_STATIC_OWNERS = new Set(Object.entries(builtInDefinitions.statics)
  .filter(([owner, members]) => !builtInDefinitions.globals[owner]?.pure && ownsItsStatics(owner, members))
  .map(([owner]) => owner));

// the `Symbol.<key>` statics core-js ships an entry for - the allowlist a `symbol/<kebab>` module
// path is checked against before a binding to it counts as that static's VALUE. the catalogue
// shape alone cannot decide it: `symbol/constructor` default-exports the Symbol constructor,
// `symbol/description` exports nothing (side-effect module) and `symbol/index` is the whole
// namespace, so a path-only match reads all three as well-known symbols
export const SYMBOL_STATIC_KEYS = new Set(Object.keys(builtInDefinitions.statics.Symbol));

// the `typeof` a static of the global `owner` reads where the built-in catalogue names it a METHOD: a function
// wherever this build serves it. null for every other static - a well-known symbol among them, whose `typeof` an
// engine core-js polyfills it on answers apart
export function staticMethodType(owner, key) {
  return Object.hasOwn(knownBuiltInReturnTypes.staticMethods[owner] ?? {}, key) ? 'function' : null;
}

// Unknown entries (including a constructor import) give no evidence about a bound receiver.
export function staticMethodUsesReceiver(owner, key) {
  return staticMethodType(owner, key) ? knownBuiltInReturnTypes.staticMethods[owner][key].usesReceiver === true : null;
}

// does core-js implement the prototype method `key` of the global constructor `owner` the way pure serves it:
// on the prototype of the constructor it substitutes (`carried` - a variant the definitions give the owner's
// type, `Promise#finally`, or a method the catalogue lists, `Map#forEach`), or through a pure dispatcher off a
// receiver that stays native (`dispatched` - `_includesMaybeArray(Array.prototype)`)
export function implementsPrototypeMethod(owner, key, how) {
  const desc = builtInDefinitions.instance[key];
  const type = owner.toLowerCase();
  if (how === 'dispatched') return !!desc?.pure?.[type];
  return !!(desc?.pure?.[type] || desc?.global?.[type]) || Object.hasOwn(knownBuiltInReturnTypes.instanceMethods[owner] ?? {}, key);
}

// covers constructors / global methods / namespaces / proxy globals - any polyfillable name
export function isKnownGlobalName(name) {
  return KNOWN_FUNCTION_GLOBALS.has(name) || KNOWN_NAMESPACE_GLOBALS.has(name)
    || POSSIBLE_GLOBAL_OBJECTS.has(name) || INJECTABLE_GLOBALS.has(name);
}

// receiverHint for a property meta - gates the resolver's instance-method fallback. only a
// STATIC-position access carries a hint (prototype/instance dispatch narrows by the real receiver
// type via enhanceMeta instead). a constructor yields 'function', a namespace / proxy-global yields
// 'object': `Array.concat` -> 'function', and concat (an `Array.prototype` method, absent on the
// `Array` constructor) has no function-variant so the resolver bails; `Array.name` -> 'function'
// resolves via the genuine `Function.prototype` variant. an unknown / non-static receiver -> null,
// leaving the resolver's default fold (e.g. `NaN.toFixed` - NaN is a Number value, not a constructor)
export function staticReceiverHint(placement, objectName) {
  if (placement !== 'static' || !objectName) return null;
  if (KNOWN_FUNCTION_GLOBALS.has(objectName)) return 'function';
  if (KNOWN_NAMESPACE_GLOBALS.has(objectName) || POSSIBLE_GLOBAL_OBJECTS.has(objectName)) return 'object';
  return null;
}

// Symbol.iterator `in`-fold canon entry (`Symbol.iterator in x` -> `_isIterable(x)`)
export const IS_ITERABLE_ENTRY = 'is-iterable';
// direct-fetch iterator canon entry (`node[Symbol.iterator]()` -> `_getIterator(node)`)
export const GET_ITERATOR_ENTRY = 'get-iterator';

// the resolution of a symbol-sourced `[Symbol.iterator]` member meta. the pure package has no
// `symbol/instance/iterator` entry (the method form IS the canonical access, dispatched on its
// own), so this constant IS the resolution - both emitters consume it wherever a kind-driven
// gate or an extraction render needs the instance shape, instead of each synthesizing the
// triple locally
export const SYMBOL_ITERATOR_PURE_RESULT = { kind: 'instance', entry: 'get-iterator-method', hintName: 'getIteratorMethod' };

// The iterator consumer requires real-symbol provenance; a string-spelled key stays raw.
export function isSourcedSymbolIteratorMeta(meta) {
  return !!meta.symbolSourced && meta.key === 'Symbol.iterator';
}

// the `$helper` entries of the pure package that detection resolves to as the EMIT CANON itself
// (`resolveSymbolIteratorEntry` / `resolveSymbolInEntry` + `SYMBOL_ITERATOR_PURE_RESULT`).
// `isEntryNeeded` exempts them from a user `exclude`: filtering the entry must not flip the
// canonical emit to a raw static-symbol read - the helper wraps native lookups and stays correct
// with its polyfill modules filtered. the other `$helper` entries of the package
// (`function/name`, `regexp/flags`) are NOT here: detection resolves those reads to the
// instance-wrapper entries instead, so the plugins never inject them
export const HELPER_CANON_ENTRIES = new Set([
  GET_ITERATOR_ENTRY,
  SYMBOL_ITERATOR_PURE_RESULT.entry,
  IS_ITERABLE_ENTRY,
]);

// the meta for a WELL-KNOWN `Symbol.<key>` read, so both emitters ask the resolver the same
// question and neither writes its answer down. What comes back is the registry's own pair - the
// entry AND the import hint, which is where `Symbol$iterator` comes from - and for `Symbol` itself
// (`{ kind: 'global', name: 'Symbol' }`) it additionally obeys the escaped-ctor and mutated-static
// rewrites no literal can. A key that names no well-known symbol resolves to nothing, and the
// caller decides what a raw `Symbol.foo` falls back to
export function symbolStaticMeta(key) {
  return { kind: 'property', object: 'Symbol', key, placement: 'static' };
}

// `Symbol.hasInstance` -> `symbol/has-instance`. pure string transform - caller must
// validate the entry exists via the resolver. lowercase first char to filter malformed
// inputs (`Symbol.XYZ` -> `symbol/-x-y-z` would silently miss the lookup)
export function symbolKeyToEntry(key) {
  if (!key?.startsWith('Symbol.')) return null;
  const prop = key.slice(7);
  if (!prop || prop[0] < 'a' || prop[0] > 'z') return null;
  return `symbol/${ prop.replaceAll(/[A-Z]/g, c => `-${ c.toLowerCase() }`) }`;
}
