import defineProperty from 'core-js-pure/es/object/define-property';
import getPrototypeOf from 'core-js-pure/es/object/get-prototype-of';

export const DESCRIPTORS = !!(() => {
  try {
    return defineProperty({}, 'a', {
      get() {
        return 7;
      },
    }).a === 7;
  } catch { /* empty */ }
})();

// V8 < 4.9 (Chrome < 49, Node < 6) cannot preserve property order when collecting non-enumerable keys.
export const OBJECT_NAMES_ORDER = (() => {
  try {
    const object = { _: 0 };
    const keys = 'qwertyuiopasdfghjklz';
    for (let i = 0; i < keys.length; i++) object[keys.charAt(i)] = i;
    delete object._;
    // eslint-disable-next-line es/no-object-getownpropertynames -- required for testing
    return Object.getOwnPropertyNames(object).join('') === keys;
  } catch {
    return false;
  }
})();

export const GLOBAL = Function('return this')();

// It should be read before loading the pure `Promise`, so don't import it above.
export const NATIVE_PROMISE_FINALLY = GLOBAL.Promise?.prototype?.finally;

// In Ladybird 2026.48.2, document.all is falsy but not callable.
export const HAS_FALSY_CALLABLE = (() => {
  const all = GLOBAL.document?.all;
  if (all === undefined || all) return false;
  try {
    all();
    return true;
  } catch {
    return false;
  }
})();

const FIREFOX_VERSION = +(/Firefox\/(\d+)/.exec(GLOBAL.navigator?.userAgent)?.[1] || 0);
// Firefox < 39 skips an own `__proto__` when enumerating objects with a null prototype.
// https://bugzilla.mozilla.org/show_bug.cgi?id=837630
export const FIREFOX_HIDDEN_PROTO = FIREFOX_VERSION > 0 && FIREFOX_VERSION < 39;
// Firefox 17-20 can reuse a custom prototype's constructor on subsequent arrays.
// https://bugzilla.mozilla.org/show_bug.cgi?id=586842
export const FIREFOX_ARRAY_CONSTRUCTOR_BUG = FIREFOX_VERSION >= 17 && FIREFOX_VERSION < 21;
// Firefox 25-32 uses the legacy getOwnPropertyNames proxy trap.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1007334
export const FIREFOX_LEGACY_PROXY = FIREFOX_VERSION >= 25 && FIREFOX_VERSION < 33;
// Firefox 33-41 has no Reflect.ownKeys; names and symbols are collected separately.
// https://bugzilla.mozilla.org/show_bug.cgi?id=987514
export const FIREFOX_SPLIT_OWN_KEYS = FIREFOX_VERSION >= 33 && FIREFOX_VERSION < 42;
// Firefox < 44 does not sort sparse array indices before string keys in `Object.getOwnPropertyNames`.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1175111
export const FIREFOX_UNORDERED_INDICES = FIREFOX_VERSION > 0 && FIREFOX_VERSION < 44;
// Firefox < 40 serializes proxies of arrays as empty arrays.
// https://bugzilla.mozilla.org/show_bug.cgi?id=895223
export const FIREFOX_EMPTY_PROXY_ARRAYS = FIREFOX_VERSION > 0 && FIREFOX_VERSION < 40;
// Native flatMap skips document.all as the mapper in Firefox.
// https://bugzilla.mozilla.org/show_bug.cgi?id=2108169
export const FIREFOX_FLAT_MAP_BUG = FIREFOX_VERSION >= 62;

// Safari 6.1-11.0, iOS 7-11.2 and PhantomJS 2 use push for Object.getOwnPropertyNames, invoking inherited setters.
// https://github.com/apple-oss-distributions/JavaScriptCore/blob/JavaScriptCore-7605.1.33.0.2/runtime/ObjectConstructor.cpp#L877
export const WEBKIT_NAMES_SETTER_BUG = /Version\/(?:6\.[12]|[7-9]|10|11\.0)\D.*Safari\/|(?:iPad|iPhone|iPod).*OS (?:10|11_[0-2]|[7-9])\D|PhantomJS\/2\./.test(GLOBAL.navigator?.userAgent);

// Safari 9 truncates `fromIndex` of `Array.prototype.includes` to 32 bits. It is not fixed:
// the bug can be detected only with a huge index, and third-party shims can walk to it one by one.
export const SAFARI_INCLUDES_FROM_INDEX_BUG = /Version\/9\.\d.*Safari\/|(?:iPad|iPhone|iPod).*OS 9_/.test(GLOBAL.navigator?.userAgent);

// Safari 10-14.0 / iOS 10-14.4 move proxy symbol keys after string keys.
// https://bugs.webkit.org/show_bug.cgi?id=216227
export const SAFARI_PROXY_SYMBOL_ORDER = /Version\/(?:1[0-3]|14\.0)\D.*Safari\/|(?:iPad|iPhone|iPod).*OS (?:1[0-3]|14_[0-4])\D/.test(GLOBAL.navigator?.userAgent);

// Safari 11.1-13.0 / iOS 11.3-13.3 native named groups inherit from `Object.prototype` instead of `null`.
// https://bugs.webkit.org/show_bug.cgi?id=204067
export const SAFARI_NAMED_GROUPS_PROTOTYPE_BUG = /Version\/(?:11\.1|12|13\.0)\D.*Safari\/|(?:iPad|iPhone|iPod).*OS (?:11_[34]|12|13_[0-3])\D/.test(GLOBAL.navigator?.userAgent);

// Safari 11.1-13.1 / iOS 11.3-13.7 native named groups read `\k` without a valid reference, like `\k<unknown>`, as `k`.
// https://bugs.webkit.org/show_bug.cgi?id=178175
export const SAFARI_NAMED_REFERENCE_BUG = /Version\/(?:11\.1|1[23])\D.*Safari\/|(?:iPad|iPhone|iPod).*OS (?:11_[34]|1[23])\D/.test(GLOBAL.navigator?.userAgent);

// Depending on JIT, native promises of Safari 11.0-14.0.0 / iOS 11.0-14.1 ignore `document.all` as a handler and as `then`.
// https://bugs.webkit.org/show_bug.cgi?id=215572
export const SAFARI_PROMISE_FALSY_CALLABLE_BUG = /Version\/(?:1[1-3]|14\.0(?!\.))\D.*Safari\/|(?:iPad|iPhone|iPod).*OS (?:1[1-3]|14_[01])\D/.test(GLOBAL.navigator?.userAgent);

const IE_DOCUMENT_MODE = +(GLOBAL.document?.documentMode || 0);
// IE8- document modes: `window` stored in a property of `window`, like `globalThis` or native `self`,
// reads back as `document.parentWindow`, a wrapper that is `!== window`.
export const IE8_WINDOW_WRAPPER = IE_DOCUMENT_MODE > 0 && IE_DOCUMENT_MODE < 9;
// IE8- document modes: native `String#replace` with a global regexp leaves `lastIndex` at the end of the last match.
export const IE8_REPLACE_LAST_INDEX_BUG = IE_DOCUMENT_MODE > 0 && IE_DOCUMENT_MODE < 9;
// IE8- document modes of IE11: unmatched captures are empty strings instead of `undefined` in native `RegExp#exec`
// and in the arguments of the native `String#replace` callback, so the polyfill has nothing to restore `undefined` from.
export const IE8_UNMATCHED_CAPTURES_BUG = IE_DOCUMENT_MODE > 0 && IE_DOCUMENT_MODE < 9;
// IE10-11 silently ignore strict writes to read-only properties with computed names, but throw for indices.
export const IE_COMPUTED_WRITE_BUG = IE_DOCUMENT_MODE === 10 || IE_DOCUMENT_MODE === 11;
// IE7 and IE8 document modes: a blank iframe has no `RegExp` constructor.
export const FOREIGN_REGEXP = !!GLOBAL.document && IE_DOCUMENT_MODE !== 7 && IE_DOCUMENT_MODE !== 8;

// Rhino's Reflect.ownKeys moves proxy symbol keys after string keys.
export const RHINO = Object.prototype.toString.call(GLOBAL.Continuation?.prototype) === '[object Continuation]';

// Rhino 1.9.0-1.9.3 accepts primitive exec results in @@match, @@replace and @@split.
// RegExp#unicode was added in Rhino 1.9.0.
export const RHINO_ACCEPTS_INVALID_EXEC_RESULT = RHINO && 'unicode' in /./;

// Rhino 1.7.13-1.9.3 ignores null returned by valueOf. On Java 8, Rhino 1.7.x treats U+180E
// as whitespace, so core-js replaces Number and handles null correctly.
export const RHINO_IGNORES_NULL_VALUE_OF = RHINO && +'\u180E1' !== 1;

export const NATIVE = GLOBAL.NATIVE || false;

export const DENO = !!GLOBAL.Deno?.version?.deno;

const denoVersion = DENO ? GLOBAL.Deno.version.deno.split('.') : [];
// Major and minor versions: Deno 1.10 -> 110, Deno 2.9 -> 209.
export const DENO_VERSION = DENO ? denoVersion[0] * 100 + +denoVersion[1] : 0;
// Deno 1.0.1 - 1.7.5 reads Array[@@species] via Array#map inside the native URL constructor.
// https://github.com/denoland/deno/blob/v1.0.1/cli/js/web/url.ts#L499-L501
export const DENO_URL_READS_SPECIES = DENO && DENO_VERSION < 108 && GLOBAL.Deno.version.deno !== '1.0.0';
// Deno < 1.8 ships V8 built without ICU, rejecting astral ID_Start characters in native identifiers and group names.
export const DENO_ASTRAL_GROUP_NAME_BUG = DENO && DENO_VERSION < 108;
// Deno < 1.34 `Error.prepareStackTrace` tries to define `__callSiteEvals` on a sealed `Error` when reading lazy `stack`.
export const DENO_SEALED_ERROR_STACK_BUG = DENO && DENO_VERSION < 134;
// Deno 1.15.0-1.44.0 uses "DOMException" instead of the exception name in native stacks.
// https://github.com/denoland/deno/pull/23986
export const DENO_DOM_EXCEPTION_STACK_NAME_BUG = DENO_VERSION >= 115 && (DENO_VERSION < 144 || GLOBAL.Deno.version.deno === '1.44.0');

export const BUN = typeof GLOBAL.Bun?.version == 'string';
// Bun 0.1.x exposes its version only on process.versions.
const bunVersion = GLOBAL.process?.versions?.bun?.split('.') || [];
export const BUN_VERSION = bunVersion.length ? bunVersion[0] * 1e6 + bunVersion[1] * 1e3 + +bunVersion[2] : 0;

// Safari 16.5-26 and Bun 0.7.1-1.3.6: native `String#replaceAll` ignores `lastIndex` of a non-global sticky regexp.
// https://bugs.webkit.org/show_bug.cgi?id=297193
export const WEBKIT_REPLACE_ALL_STICKY_BUG = BUN_VERSION > 7000 && BUN_VERSION < 1003007
  || /Version\/(?:16\.[5-9]|1[78]|26)\D.*Safari\/|(?:iPad|iPhone|iPod).*OS (?:16_[5-7]|1[78]|26)\D/.test(GLOBAL.navigator?.userAgent);

export const NODE = !BUN && Object.prototype.toString.call(GLOBAL.process) === '[object process]';

// NodeJS on ChakraCore: `global`, which core-js takes as the global object, is a wrapper over the global object of the engine
export const NODE_CHAKRACORE_GLOBAL_WRAPPER = NODE && GLOBAL.process.jsEngine === 'chakracore';

const nodeVersion = NODE ? GLOBAL.process.versions.node.split('.') : [];
// Major and minor versions: NodeJS 10.1 -> 1001.
export const NODE_VERSION = NODE ? nodeVersion[0] * 100 + +nodeVersion[1] : 0;
// NodeJS 0.11.0-0.11.14 and 7.0-8.6 can format the stack header before DOMException sets the error name.
// https://github.com/nodejs/node/blob/v0.11.15/deps/v8/src/messages.js#L1126
// https://github.com/nodejs/node/blob/v8.7.0/deps/v8/src/builtins/builtins-error.cc#L61-L76
export const NODE_EAGER_ERROR_STACK = NODE && !NODE_CHAKRACORE_GLOBAL_WRAPPER && (
  nodeVersion[0] === '0' && nodeVersion[1] === '11' && nodeVersion[2] < 15
  || nodeVersion[0] === '7' || nodeVersion[0] === '8' && nodeVersion[1] < 7
);
// NodeJS 0.11.0-0.11.3 has its own implementation of buffers and views:
// a native `DataView` can't be created on an empty buffer or at the end of a buffer.
export const NODE_EMPTY_DATA_VIEW_BUG = NODE && nodeVersion[0] === '0' && (nodeVersion[1] < 11 || nodeVersion[1] === '11' && nodeVersion[2] < 4);
const CHROME_VERSION = +(/Chrome\/(\d+)/.exec(GLOBAL.navigator?.userAgent)?.[1] || 0);
const v8Version = NODE ? GLOBAL.process.versions.v8 : DENO ? GLOBAL.Deno.version.v8 : '';
// Before V8 3.15 even checking Object.prototype for indices can call inherited setters.
// https://github.com/v8/v8/commit/af824eab8f7910e75bb38ce915deb514e62a0be7
export const V8_SLICE_SETTER_BUG = /^3\.(?:\d|1[0-4])\./.test(v8Version) || CHROME_VERSION > 0 && CHROME_VERSION < 25;
// V8 3.11 can enumerate dictionary keys in hash order instead of insertion order.
export const V8_UNORDERED_KEYS = /^3\.11\./.test(v8Version);
// Chrome < 28 and NodeJS 0.8-0.10 read the prototype for `__proto__`.
// Chrome 25-27 also forbids defining an own data property with that name.
export const V8_PROTO_READ_BUG = /^3\.1[1-4]\./.test(v8Version) || CHROME_VERSION > 0 && CHROME_VERSION < 28;
// V8 11.1-11.3 (Chrome 111-113, NodeJS 20): a length-tracking view can't be created on a resizable buffer
// with a byte length that is not a multiple of the element size, https://github.com/v8/v8/commit/b21c7b097995
export const V8_LENGTH_TRACKING_VIEW_ALIGNMENT_BUG = /^11\.[0-3]\./.test(v8Version) || CHROME_VERSION > 110 && CHROME_VERSION < 114;
// V8 ~ Chrome 41-50 native `String.prototype[@@iterator]` accepts `null` and `undefined` as `this`
export const V8_STRING_ITERATOR_RECEIVER_BUG = /^(?:3\.3|4\.|5\.0)/.test(v8Version) || CHROME_VERSION > 40 && CHROME_VERSION < 51;
// V8 < 13.7 can loop on an empty global match with `v` outside the fast path.
// https://issues.chromium.org/issues/42203113
export const V8_REPLACE_UNICODE_SETS_BUG = /^(?:11|12|13\.[0-6])\./.test(v8Version)
  || CHROME_VERSION > 0 && CHROME_VERSION < 137;
// V8 ~ Chrome 57-69 native `String.prototype.{ padStart, padEnd }` are buggy with huge lengths.
// Test it only there: Edge 15-18 have one of these bugs too, legacy engines and Rhino can run out of memory.
export const V8_STRING_PAD_BUG = /^(?:5\.[7-9]|6\.)/.test(v8Version) || /Chrome\/(?:5[7-9]|6\d)\.(?!.*Edge\/)/.test(GLOBAL.navigator?.userAgent);
// Hermes got native named groups together with bytecode 90 (React Native 0.71).
const HERMES_BYTECODE_VERSION = +(GLOBAL.HermesInternal?.getRuntimeProperties?.()['Bytecode Version'] || 0);
// Firefox 67-102 and Hermes through 260318099.0.9 sort typed arrays in place.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1763606
// https://github.com/facebook/hermes/commit/ea680397665bd0e48de5bb80e61ccc3a42702190
export const TYPED_ARRAY_SORT_IN_PLACE = FIREFOX_VERSION >= 67 && FIREFOX_VERSION < 103
  || HERMES_BYTECODE_VERSION > 0 && HERMES_BYTECODE_VERSION <= 99;
// Safari / iOS 10-17.3 and Bun < 1.0.19 also observe writes made by the comparator.
// https://github.com/WebKit/WebKit/commit/a09e68d41ee57705c2f983578869cf4d72964372
export const TYPED_ARRAY_SORT_READS_RECEIVER = TYPED_ARRAY_SORT_IN_PLACE
  || /Version\/(?:1[0-6]|17\.[0-3])\D.*Safari\/|(?:iPad|iPhone|iPod).*OS (?:1[0-6]|17_[0-3])\D/.test(GLOBAL.navigator?.userAgent)
  || BUN && /^(?:0\.|1\.0\.(?:\d|1[0-8])$)/.test(GLOBAL.Bun.version);
// V8 6.4-9.5 (Chrome 64-95, NodeJS 10.0-17.1), Firefox 78-104, Safari 11.1-13.1 / iOS 11.3-13.7, Hermes (all with them,
// up to 260318099.0.8) and Ladybird 2026.48 native named groups read `\k` in a character class as `k`.
// EdgeHTML and Ladybird report a Chrome version in their user agents.
export const CLASS_NAMED_REFERENCE_BUG = /^(?:6\.[4-9]\.|[78]\.|9\.[0-5]\.)/.test(v8Version)
  || CHROME_VERSION > 63 && CHROME_VERSION < 96 && !/Edge\//.test(GLOBAL.navigator?.userAgent)
  || FIREFOX_VERSION > 77 && FIREFOX_VERSION < 105 || SAFARI_NAMED_REFERENCE_BUG || HERMES_BYTECODE_VERSION > 89
  || /Ladybird\//.test(GLOBAL.navigator?.userAgent);
// NodeJS 0.11.4-0.11.8 (V8 3.20-3.21): native `ArrayBuffer.prototype.slice` takes the length from an own `byteLength`.
export const NODE_ARRAY_BUFFER_SLICE_OWN_LENGTH_BUG = NODE && /^3\.2[01]\./.test(GLOBAL.process.versions.v8);
// Node.js 17-20 throws a TypeError for a MessagePort omitted from the transfer list.
// https://github.com/nodejs/node/issues/40841
export const NODE_MESSAGE_PORT_TYPE_ERROR = NODE && !DENO && nodeVersion[0] >= 17 && nodeVersion[0] < 21;

const $TYPED_ARRAYS = {
  Float32Array: 4,
  Float64Array: 8,
  Int8Array: 1,
  Int16Array: 2,
  Int32Array: 4,
  Uint8Array: 1,
  Uint16Array: 2,
  Uint32Array: 4,
  Uint8ClampedArray: 1,
};

if (GLOBAL.Float16Array) $TYPED_ARRAYS.Float16Array = 2;

export const TYPED_ARRAYS = [];

for (const name in $TYPED_ARRAYS) TYPED_ARRAYS.push({
  name,
  TypedArray: GLOBAL[name],
  bytes: $TYPED_ARRAYS[name],
  $: Number,
});

export const TYPED_ARRAYS_WITH_BIG_INT = [...TYPED_ARRAYS];

// ChakraCore 1.10 - 1.11 have `BigUint64Array`, but no `BigInt`
for (const name of ['BigInt64Array', 'BigUint64Array']) if (GLOBAL[name] && GLOBAL.BigInt) TYPED_ARRAYS_WITH_BIG_INT.push({
  name,
  TypedArray: GLOBAL[name],
  bytes: 8,
  // eslint-disable-next-line es/no-bigint -- safe
  $: BigInt,
});

export const LITTLE_ENDIAN = (() => {
  try {
    return new GLOBAL.Uint8Array(new GLOBAL.Uint16Array([1]).buffer)[0] === 1;
  } catch {
    return true;
  }
})();

// eslint-disable-next-line es/no-object-setprototypeof -- detection
export const PROTO = !!Object.setPrototypeOf || '__proto__' in Object.prototype;

export let REDEFINABLE_PROTO = false;

try {
  // Chrome 27- bug, also a bug for native `JSON.parse`
  defineProperty({}, '__proto__', { value: 42, writable: true, configurable: true, enumerable: true });
  REDEFINABLE_PROTO = true;
} catch { /* empty */ }

function getThis() {
  return this;
}

export const STRICT_THIS = getThis();
export const STRICT = !STRICT_THIS;
// In Rhino 1.7.13-1.9.3, a plain call gets the global object even in strict mode.
// In 1.7.13-1.8.1, `.call` preserves nullish receivers only in compiled code. Since 1.9.0 it does so in both modes.
export const STRICT_CALL = getThis.call(null) === null && getThis.call(undefined) === undefined;

// Rhino 1.9.0-1.9.3 unboxes String receivers before calling @@replace and @@split.
// In the unit bundles, STRICT_CALL distinguishes these releases from Rhino 1.8.x.
// https://github.com/mozilla/rhino/issues/2681
export const RHINO_UNBOXES_STRING_RECEIVER = RHINO && !STRICT && STRICT_CALL;

export const FREEZING = !function () {
  try {
    // eslint-disable-next-line es/no-object-isextensible, es/no-object-preventextensions -- detection
    return Object.isExtensible(Object.preventExtensions({}));
  } catch {
    return true;
  }
}();

// Safari 5.1 allows strict writes to read-only elements and new indices on non-extensible arrays.
export const SAFARI_ARRAY_INDEX_WRITE_BUG = STRICT && DESCRIPTORS && FREEZING && (() => {
  try {
    const array = [1];
    defineProperty(array, 0, { writable: false });
    // eslint-disable-next-line es/no-object-preventextensions -- guarded by FREEZING
    Object.preventExtensions(array);
    array[0] = 2;
    array[1] = 3;
    return array[0] === 2 && array[1] === 3;
  } catch {
    return false;
  }
})();

// Safari 5.1 `Object.freeze([])` leaves `length` writable.
export const FREEZES_ARRAY_LENGTH = FREEZING && !function () {
  try {
    // eslint-disable-next-line es/no-object-freeze, es/no-object-getownpropertydescriptor -- detection
    return Object.getOwnPropertyDescriptor(Object.freeze([]), 'length').writable;
  } catch {
    return true;
  }
}();

// Safari 5.1 and Hermes `Object.freeze(fn)` leave unmaterialized `prototype` writable.
export const FREEZES_FUNCTION_PROTOTYPE = FREEZING && !function () {
  try {
    function fn() { /* empty */ }
    // eslint-disable-next-line es/no-object-freeze, es/no-object-getownpropertydescriptor -- detection
    return Object.getOwnPropertyDescriptor(Object.freeze(fn), 'prototype').writable;
  } catch {
    return true;
  }
}();

export const CORRECT_PROTOTYPE_GETTER = !function () {
  try {
    function F() { /* empty */ }
    F.prototype.constructor = null;
    // eslint-disable-next-line es/no-object-getprototypeof -- detection
    return Object.getPrototypeOf(new F()) !== F.prototype;
  } catch {
    return true;
  }
}();

// ES2023 symbols as keys of weak collections. V8 3.28-4.2 accepts registered symbols too, core-js does not support it.
export const WEAK_SYMBOL_KEYS = (() => {
  try {
    new GLOBAL.WeakMap().set(GLOBAL.Symbol('key'), 1);
  } catch {
    return false;
  }
  try {
    new GLOBAL.WeakMap().set(GLOBAL.Symbol.for('key'), 1);
  } catch {
    return true;
  }
  return false;
})();

// FF < 23 throws an error, Safari 5.1 leaves `length` writable.
export const REDEFINABLE_ARRAY_LENGTH_DESCRIPTOR = DESCRIPTORS && !function () {
  try {
    // eslint-disable-next-line es/no-object-getownpropertydescriptor -- detection
    return Object.getOwnPropertyDescriptor(defineProperty([], 'length', { writable: false }), 'length').writable;
  } catch {
    return true;
  }
}();

// The native `%AsyncIteratorPrototype%` where `core-js` can get it
export const NativeAsyncIteratorPrototype = (() => {
  if (
    !NODE && !DENO && !BUN && !GLOBAL.USE_FUNCTION_CONSTRUCTOR
    && !GLOBAL.ReadableStream?.prototype[GLOBAL.Symbol?.asyncIterator]
  ) return;
  try {
    return getPrototypeOf(getPrototypeOf(getPrototypeOf(Function('return async function*(){}()')())));
  } catch { /* empty */ }
})();

export const WHITESPACES = '\u0009\u000A\u000B\u000C\u000D\u0020\u00A0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200A\u202F\u205F\u3000\u2028\u2029\uFEFF';

// eslint-disable-next-line es/no-number-maxsafeinteger -- safe
export const MAX_SAFE_INTEGER = Number.MAX_SAFE_INTEGER || 9007199254740991;

// eslint-disable-next-line es/no-number-minsafeinteger -- safe
export const MIN_SAFE_INTEGER = Number.MIN_SAFE_INTEGER || -9007199254740991;
