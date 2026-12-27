'use strict';
/* eslint-disable prefer-regex-literals, radix, unicorn/prefer-global-this -- required for testing */
/* eslint-disable regexp/no-empty-capturing-group, regexp/no-lazy-ends, regexp/no-useless-quantifier -- required for testing */
// built-ins are read from here: in the Rhino shell, `global` is a function, not the global object
var GLOBAL = Function('return this')();
var WHITESPACES = '\u0009\u000A\u000B\u000C\u000D\u0020\u00A0\u1680\u2000\u2001\u2002' +
  '\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200A\u202F\u205F\u3000\u2028\u2029\uFEFF';

var NOT_WHITESPACES = '\u200B\u0085\u180E';

var USERAGENT = GLOBAL.navigator && GLOBAL.navigator.userAgent || '';

var process = GLOBAL.process;
var Bun = GLOBAL.Bun;
var Deno = GLOBAL.Deno;
var versions = process && process.versions || Deno && Deno.version;
var BUN_VERSION = Bun && Bun.version || versions && versions.bun;
var IS_BUN = typeof BUN_VERSION == 'string';
// Bun is based on JavaScriptCore, but reports a V8 version for compatibility with NodeJS
var v8 = versions && !IS_BUN && versions.v8;

var match, V8_VERSION;

if (v8) {
  match = v8.split('.');
  // in old Chrome, versions of V8 isn't V8 = Chrome / 10
  // but their correct versions are not interesting for us
  V8_VERSION = match[0] > 0 && match[0] < 4 ? 1 : +(match[0] + match[1]);
}

// BrowserFS NodeJS `process` polyfill incorrectly set `.v8` to `0.0`
// so check `userAgent` even if `.v8` exists, but 0
if (!V8_VERSION && USERAGENT && !/Ladybird\//.test(USERAGENT)) {
  match = USERAGENT.match(/Edge\/(\d+)/);
  if (!match || match[1] >= 74) {
    match = USERAGENT.match(/Chrome\/(\d+)/);
    if (match) V8_VERSION = +match[1];
  }
}

// not `var webkit`: top-level names are globals of the page, and WebKit pages with message handlers have `window.webkit`
match = !/Ladybird\//.test(USERAGENT) && USERAGENT.match(/AppleWebKit\/(\d+)\./);
var WEBKIT_VERSION = !!match && +match[1];

var IS_BROWSER = typeof window == 'object' && typeof Deno != 'object';
var IS_DENO = typeof Deno == 'object' && Deno && typeof Deno.version == 'object';

var IS_NODE = !IS_BUN && !IS_DENO && Object.prototype.toString.call(process) === '[object process]';

// Cloudflare Workers and Google Apps Script run V8 but may not expose its version.
var IS_CLOUDFLARE_OR_GAS = USERAGENT.slice(0, 18) === 'Cloudflare-Workers'
  || !IS_BROWSER && !IS_BUN && !IS_DENO && !IS_NODE && 'ScriptApp' in GLOBAL && 'Utilities' in GLOBAL;

// do not probe the allocation failure: these NodeJS and Deno versions crash instead of throwing
var ARRAY_BUFFER_TRANSFER_BUG = IS_NODE && /^(?:21\.|22\.[0-3]\.)/.test(versions.node)
  || IS_DENO && /^1\.(?:3[3-9]|4[0-3])\./.test(Deno.version.deno);

// NodeJS 26.0.0 - 26.15.0 and 27.0.0-alpha.0.0.0 - 27.0.0-alpha.0.3.0 corrupt memory
// after an error in nested JSON, so do not probe such an error,
// https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability
// Deno and Electron also report a version of NodeJS, but not its build of V8
var UNSAFE_JSON_PARSE = /-node\./.test(v8)
  && /^(?:26\.(?:(?:\d|1[0-4])\.|15\.0)|27\.0\.0-alpha\.0\.[0-3]\.)/.test(versions.node);

var WEBKIT_STRING_PAD_BUG = WEBKIT_VERSION === 602;

// do not probe it: such a call crashes Rhino with an out of memory error
var V8_STRING_PAD_BUG = V8_VERSION && V8_VERSION < 70;

function ITERATOR_RESULT_CHECK_SUPPORT() {
  // Same WebKit and pre-Safari 15 JSC detection as iterator-result-webkit-bug.
  if (!WEBKIT_VERSION || WEBKIT_VERSION <= 537) return true;
  try {
    var prototype = Function.prototype;
    var caller = Object.getOwnPropertyDescriptor(prototype, 'caller');
    var args = Object.getOwnPropertyDescriptor(prototype, 'arguments');
    return !caller || !args || typeof caller.get != 'function' || caller.get !== args.get;
  } catch (error) {
    return true;
  }
}

function DESCRIPTORS_SUPPORT() {
  return Object.defineProperty({}, 'a', {
    get: function () { return 7; }
  }).a === 7;
}

var DESCRIPTORS = function () {
  try {
    return DESCRIPTORS_SUPPORT();
  } catch (error) {
    return false;
  }
}();

function OBJECT_ENUMERATION_SUPPORT(name) {
  var method = Object[name];
  if (!method || !DESCRIPTORS) return !!method;
  var defineProperty = Object.defineProperty;
  var read = '';
  // `a` is an accessor from the start since Safari 13- moves redefined data properties to the end
  var source = {};
  defineProperty(source, 'a', { enumerable: true, get: function () {
    defineProperty(source, 'b', { enumerable: true, get: function () { read += 'b'; } });
    defineProperty(source, 'c', { enumerable: false, get: function () { read += 'c'; } });
  } });
  defineProperty(source, 'b', { configurable: true, value: 2 });
  source.c = 3;
  if (name === 'assign') method({}, source);
  else method(source);
  return read === 'b';
}

function V8_PROTOTYPE_DEFINE_BUG() {
  return Object.defineProperty(function () { /* empty */ }, 'prototype', {
    value: 42,
    writable: false
  }).prototype === 42;
}

function PROMISES_SUPPORT() {
  var promise = new Promise(function (resolve) { resolve(1); });
  function empty() { /* empty */ }
  var FakePromise = (promise.constructor = {})[Symbol.species] = function (exec) {
    exec(empty, empty);
  };

  return promise.then(empty) instanceof FakePromise
    && V8_VERSION !== 66
    // Replacing Deno's native Promise for rejection tracking breaks host APIs.
    && (!IS_BROWSER || typeof PromiseRejectionEvent == 'function');
}

function PROMISE_SPECIES_AND_TAG_SUPPORT() {
  return Promise[Symbol.species] === Promise && Promise.prototype[Symbol.toStringTag] === 'Promise';
}

function PROMISE_STATICS_ITERATION() {
  var ITERATION_SUPPORT = false;
  try {
    var object = {};
    object[Symbol.iterator] = function () {
      return {
        next: function () {
          return { done: ITERATION_SUPPORT = true };
        }
      };
    };
    Promise.all(object).then(undefined, function () { /* empty */ });
  } catch (error) { /* empty */ }
  return ITERATION_SUPPORT && createIteratorStepErrorsTest(function (iterable) {
    Promise.all(iterable).then(undefined, function () { /* empty */ });
  })() && createNextReadOnceTest(function (iterable) {
    Promise.all(iterable).then(undefined, function () { /* empty */ });
  })();
}

function SYMBOLS_SUPPORT() {
  return Object.getOwnPropertySymbols && String(Symbol('symbol detection')) && !(V8_VERSION && V8_VERSION < 41);
}

var SYMBOL_REGISTRY = [SYMBOLS_SUPPORT, function () {
  return Symbol['for'] && Symbol.keyFor;
}];

// Firefox 49-52 accepts a symbol in the RegExpCreate fallback of match and search.
function hasCorrectSymbolFallback(method, symbol) {
  if (typeof symbol != 'symbol') return true;
  try {
    ''[method](symbol);
  } catch (error) {
    return error instanceof TypeError;
  }
  return false;
}

// Firefox 116-149 ignores the `v` flag when advancing after an empty match before a surrogate pair.
// Check it without `g` since the string methods can loop there with `g`.
// https://bugzilla.mozilla.org/show_bug.cgi?id=2020772
function hasCorrectUnicodeSetsAdvance() {
  var re;
  try {
    // eslint-disable-next-line regexp/no-empty-group -- required for testing
    re = RegExp('(?:)', 'v');
  } catch (error) {
    // no native v flag
    return true;
  }
  return '\uD83D\uDE00'.split(re).length === 1;
}

// Firefox 132 fixed `match`. Stop after the second call since the native method can loop in older versions.
// https://bugzilla.mozilla.org/show_bug.cgi?id=1899413
function hasCorrectUnicodeSetsMatch() {
  // eslint-disable-next-line regexp/no-empty-group -- required for testing
  var re = RegExp('(?:)', 'gv');
  var calls = 0;
  re.exec = function () {
    return calls++ ? null : [''];
  };
  '\uD83D\uDE00'.match(re);
  return re.lastIndex === 2;
}

// V8 5.0-6.3 (match, search), V8 5.0-5.9 (split, replace), Firefox 49 (search, split, replace),
// and Safari 10-13 (replace) call `null` well-known symbol methods instead of treating them as `undefined`.
function hasNullMethodFallback(method, symbol) {
  var O = {};
  O[symbol] = null;
  try {
    ''[method](O);
    return true;
  } catch (error) {
    return false;
  }
}

function ACCEPTS_INVALID_URL(input) {
  try {
    return !!new URL(input);
  } catch (error) { /* empty */ }
}

// The first part of the `URL` and `URLSearchParams` detection: what it was before the checks of hosts,
// non-special URLs, blob origins and record keys. The modules that only add a method to the native constructors keep
// their compat data, so they are tested against this part alone
// TODO: In `core-js@4`, merge it back into `URL_AND_URL_SEARCH_PARAMS_SUPPORT`: test those modules as
// "the constructors are polyfilled or the method is supported" and set their compat data to the first versions
// from which that always holds
function URL_AND_URL_SEARCH_PARAMS_SUPPORT_LEGACY() {
  // eslint-disable-next-line unicorn/relative-url-style -- required for testing
  var url = new URL('b?a=1&b=2&c=3', 'https://a');
  var searchParams = url.searchParams;
  var result = '';
  url.pathname = 'c%20d';
  searchParams.forEach(function (value, key) {
    searchParams['delete']('b');
    result += key + value;
  });
  return searchParams.sort
    && url.href === 'https://a/c%20d?a=1&c=3'
    && searchParams.get('c') === '3'
    && String(new URLSearchParams('?a=1')) === 'a=1'
    && searchParams[Symbol.iterator]
    && new URL('https://a@b').username === 'a'
    && new URLSearchParams(new URLSearchParams('a=b')).get('a') === 'b'
    && new URL('https://\u0442\u0435\u0441\u0442').host === 'xn--e1aybc'
    && new URL('https://a#\u0431').hash === '#%D0%B1'
    && result === 'a1c3'
    // throws in Safari 14.0-: https://bugs.webkit.org/show_bug.cgi?id=215734
    && new URL('https://x', undefined).host === 'x';
}

function URL_AND_URL_SEARCH_PARAMS_SUPPORT() {
  // Deno before 1.44 loses this record key when `es.object.proto` installs the setter
  if (IS_DENO) {
    var key = '__proto__';
    var missing = !(key in Object.prototype);
    // eslint-disable-next-line no-extend-native -- emulate the polyfilled setter for this probe only
    if (missing) Object.defineProperty(Object.prototype, key, { configurable: true, set: function () { /* empty */ } });
    try {
      if (new URLSearchParams(JSON.parse('{"__proto__":1}')).get(key) !== '1') return false;
    } finally {
      if (missing) delete Object.prototype[key];
    }
  }
  return URL_AND_URL_SEARCH_PARAMS_SUPPORT_LEGACY()
    // forbidden host code points are accepted in Safari 15.3-, NodeJS 18.5- and Deno 1.25.1-
    && !ACCEPTS_INVALID_URL('http://a\u0001b')
    // hosts ending in an invalid number are accepted there, in Chrome 94- and Firefox 118-
    && !ACCEPTS_INVALID_URL('http://foo.09')
    // non-special URLs have no host in Chrome 129- and Firefox 132-
    // eslint-disable-next-line unicorn/relative-url-style -- required for testing
    && new URL('i', 'sc://ho/pa').host === 'ho'
    // and accept forbidden host code points there
    && !ACCEPTS_INVALID_URL('sc://a<b')
    // hosts that are IPv4 addresses only after percent-decoding break URLs
    // in NodeJS 18.17 - 18.19, 20.0 - 20.11 and 21.0 - 21.6
    && new URL('http://127.0.0.%31').host === '127.0.0.1'
    // Bun before 1.0.4 does not return the origin of the inner URL
    // https://github.com/oven-sh/bun/pull/5825
    && new URL('blob:https://a/b').origin === 'https://a'
    // record keys that shadow `Object.prototype` are dropped in NodeJS 16.17 - 18.16 and 19
    && String(new URLSearchParams({ constructor: 1 })) === 'constructor=1';
}

// eslint-disable-next-line no-proto -- safe
var PROTOTYPE_SETTING_AVAILABLE = Object.setPrototypeOf || {}.__proto__;

function OBJECT_PROTOTYPE_ACCESSORS_SUPPORT() {
  // the detection crashes old WebKit, so the module forces the polyfill there
  // https://github.com/zloirock/core-js/issues/232
  if (WEBKIT_VERSION && WEBKIT_VERSION < 535) return false;
  try {
    Object.prototype.__defineSetter__.call(null, Math.random(), function () { /* empty */ });
  } catch (error) {
    return Object.prototype.__defineSetter__;
  }
}

function OBJECT_DEFINE_ACCESSOR_SUPPORT(name) {
  if (!OBJECT_PROTOTYPE_ACCESSORS_SUPPORT()) return false;
  var array = [1];
  array[name]('0', function () { /* empty */ });
  return Object.keys(array).length === 1;
}

function SAFE_ITERATION_CLOSING_SUPPORT() {
  var SAFE_CLOSING = false;
  try {
    var called = 0;
    var iteratorWithReturn = {
      next: function () {
        return { done: !!called++ };
      },
      'return': function () {
        SAFE_CLOSING = true;
      }
    };
    iteratorWithReturn[Symbol.iterator] = function () {
      return this;
    };
    Array.from(iteratorWithReturn, function () { throw new Error('close'); });
  } catch (error) {
    return SAFE_CLOSING;
  }
}

// the consumer should not close the iterator on errors from IteratorStepValue
// V8 ~ Chrome 51-53 and Rhino, and for some consumers modern V8 and Hermes, close it
function createIteratorStepErrorsTest(exec) {
  return function () {
    var closed = false;
    var iterable = {};
    iterable[Symbol.iterator] = function () {
      return {
        next: function () {
          return Object.defineProperty({}, 'value', { get: function () { throw 1; } });
        },
        'return': function () { closed = true; }
      };
    };
    try {
      exec(iterable);
    } catch (error) {
      // only the step error, not a missing method
      if (error !== 1) return false;
    }
    return !closed;
  };
}

// the consumer should read `next` once, V8 ~ Chrome < 65, Firefox < 60, Safari < 11 and ChakraCore read it on each step
function createNextReadOnceTest(exec) {
  return function () {
    var reread = false;
    var called = false;
    var iterable = {};
    iterable[Symbol.iterator] = function () {
      var iterator = {
        next: function () {
          var done = called;
          called = true;
          iterator.next = function () {
            reread = true;
            return { done: true };
          };
          return { done: done, value: [{}, {}] };
        }
      };
      return iterator;
    };
    exec(iterable);
    return called && !reread;
  };
}

function ARRAY_BUFFER_SUPPORT() {
  return ArrayBuffer && DataView;
}

var TYPED_ARRAY_CONSTRUCTORS_LIST = {
  Int8Array: 1,
  Uint8Array: 1,
  Uint8ClampedArray: 1,
  Int16Array: 2,
  Uint16Array: 2,
  Int32Array: 4,
  Uint32Array: 4,
  Float32Array: 4,
  Float64Array: 8
};

function ARRAY_BUFFER_VIEWS_SUPPORT() {
  for (var constructor in TYPED_ARRAY_CONSTRUCTORS_LIST) if (!GLOBAL[constructor]) return false;
  return ARRAY_BUFFER_SUPPORT();
}

function TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS() {
  try {
    return !Int8Array(1);
  } catch (error) { /* empty */ }
  try {
    return !new Int8Array(-1);
  } catch (error) { /* empty */ }
  new Int8Array();
  new Int8Array(null);
  new Int8Array(1.5);

  var called = 0;
  var iterable = {
    next: function () {
      return { done: !!called++, value: 1 };
    }
  };
  iterable[Symbol.iterator] = function () {
    return this;
  };

  return new Int8Array(iterable)[0] === 1
    && new Int8Array(new ArrayBuffer(2), 1, undefined).length === 1
    // Hermes closes the iterator on errors from the `value` getter of the iterator result
    && createIteratorStepErrorsTest(function (it) {
      new Int8Array(it);
    })()
    && createNextReadOnceTest(function (it) {
      new Int8Array(it);
    })();
}

function TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT() {
  // constructors inherit both from %TypedArray%
  return Int8Array[Symbol.species] === Int8Array && new Int8Array(1)[Symbol.toStringTag] === 'Int8Array';
}

function NCG_SUPPORT() {
  var re = RegExp('(?<a>b)');
  return re.exec('b').groups.a === 'b' &&
    'b'.replace(re, '$<a>c') === 'bc';
}

function REGEXP_SOURCE_SUPPORT() {
  var source = GLOBAL.RegExp('/\n\r\u2028\u2029\\\n').source;
  return source.charAt(0) !== '/' && !/[\n\r\u2028\u2029]/.test(source);
}

function createIsRegExpLogicTest(name) {
  return function () {
    var regexp = /./;
    var object = {};
    try {
      '/./'[name](regexp);
      return false;
    } catch (error1) { /* empty */ }
    try {
      regexp[Symbol.match] = false;
      if (!'/./'[name](regexp)) return false;
      // Rhino <= 1.9.3 ignores `Symbol.match` on ordinary objects.
      object[Symbol.match] = true;
    } catch (error2) {
      return false;
    }
    try {
      '/./'[name](object);
      return false;
    } catch (error3) {
      return true;
    }
  };
}

function createStringHTMLMethodTest(METHOD_NAME) {
  return function () {
    var test = ''[METHOD_NAME]('"');
    return test === test.toLowerCase() && test.split('"').length <= 3;
  };
}

function createStringTrimMethodTest(METHOD_NAME) {
  return function () {
    return !WHITESPACES[METHOD_NAME]()
      && NOT_WHITESPACES[METHOD_NAME]() === NOT_WHITESPACES
      && !!'\u180E'[METHOD_NAME]()
      && WHITESPACES[METHOD_NAME].name === METHOD_NAME;
  };
}

function createArrayIterationTest(METHOD_NAME) {
  return function () {
    var method = Array.prototype[METHOD_NAME];
    if (!method) return false;
    try {
      method.call(null, function () { /* empty */ }, 1);
      return false;
    } catch (error) { /* empty */ }
    // V8 3.31 - 5.0 skips inherited indices after the callback shortens a packed array: https://codereview.chromium.org/1706213002
    // `reduceRight` in V8 5.9 - 6.2 visits inherited indices beyond the length: https://chromium-review.googlesource.com/c/v8/v8/+/700676
    if (Object.setPrototypeOf) {
      var array = [1, 1, 1, 1];
      var calls = 0;
      Object.setPrototypeOf(array, { 2: 1, 3: 1, 4: 1 });
      method.call(array, function () {
        calls++;
        array.length = 2;
        return METHOD_NAME === 'every';
      }, 0);
      if (calls !== 4 && '2' in array) return false;
    }
    // The element is the first argument of an iteration callback and the second of a reducer with initial value 0.
    function stop(first, second) { throw first || second; }
    // Check that the callback stops the method before trying a length that wraps to zero with ToUint32.
    try {
      method.call({ 0: stop, length: 1 }, stop, 0);
      return false;
    } catch (error) {
      if (error !== stop) return false;
    }
    try {
      var object = { 0: stop, length: 4294967296 };
      if (METHOD_NAME === 'reduceRight') {
        // Stop immediately at the usual 32-bit limits. Bound the backward scan even for other clamps.
        object[4294967295] = stop;
        object[4294967294] = object[2147483647] = object[2147483646] = object[1073741822] = 1;
        for (var i = 0; i < object.length; i += 0x400000) object[i] = 1;
      }
      method.call(object, stop, 0);
    } catch (error) {
      return error === stop;
    }
    return false;
  };
}

function createArrayMethodSpeciesTest(METHOD_NAME, args) {
  return function () {
    var array = [1];
    var constructor = array.constructor = {};
    constructor[Symbol.species] = function (length) {
      // Rhino 1.9.0+ passes 0 to the species constructor of slice and splice.
      return { foo: METHOD_NAME === 'slice' || METHOD_NAME === 'splice' ? length : 1 };
    };
    var result = array[METHOD_NAME].apply(array, args || []);
    // In Rhino 1.9.0 - 1.9.3, flat sets length on the species result, converts depth before reading length
    // and consults the constructors of nested arrays. Checking the first bug catches all affected versions.
    // https://github.com/mozilla/rhino/pull/2601
    return result.foo === 1 && (METHOD_NAME !== 'flat' || !('length' in result));
  };
}

// V8 < 8.2 keeps -0 from a count that truncates to -0 (the deletion count of `splice`, the end of `slice`) for the
// species constructor or the result `length`; its later builtins only while elements follow the start
// https://issues.chromium.org/issues/42200281
function createArrayMethodZeroLengthTest(METHOD_NAME, start, end) {
  return function () {
    var count;
    var array = [1];
    array.constructor = {};
    array.constructor[Symbol.species] = function (length) {
      count = length;
      return {};
    };
    var result = array[METHOD_NAME](start, end);
    return count === 0 && 1 / count > 0 && 1 / result.length > 0;
  };
}

function createSpliceTestObject() {
  function stop() { throw new Error('Unexpected index access'); }
  // eslint-disable-next-line math/prefer-number-max-safe-integer -- also used in engines without Number.MAX_SAFE_INTEGER
  var O = { length: 0x1FFFFFFFFFFFFF };
  if (DESCRIPTORS) {
    var guard = { get: stop, set: stop };
    Object.defineProperty(O, 0, guard);
    Object.defineProperty(O, O.length - 3, guard);
  }
  return O;
}

function createSetLike(size) {
  return {
    size: size,
    has: function () {
      return false;
    },
    keys: function () {
      return {
        next: function () {
          return { done: true };
        }
      };
    }
  };
}

/* eslint-disable unicorn/no-collection-bracket-access -- call the Set method under test by name */
// a method using `keys` of a set-like object calls it without arguments and throws on a primitive result of its `next`
// WebKit ~ Safari 26.2 - 26.6 and Bun 1.2.23 - 1.3.11 accept a primitive result of `keys().next()`
// https://bugs.webkit.org/show_bug.cgi?id=309961
// WebKit ~ Safari < 18.4 and Bun < 1.1.31 pass an argument to `keys`
// https://bugs.webkit.org/show_bug.cgi?id=280952
function setLikeKeysProtocolIsCorrect(METHOD_NAME) {
  var keysArguments = -1;
  var nextCalls = 0;
  try {
    new Set([1])[METHOD_NAME]({
      size: 0,
      has: function () {
        return false;
      },
      keys: function () {
        keysArguments = arguments.length;
        return {
          next: function () {
            return nextCalls++ ? { done: true } : 1;
          }
        };
      }
    });
  } catch (error) {
    return !keysArguments && nextCalls === 1;
  }
  return false;
}

function createSetMethodTest(METHOD_NAME, callback) {
  return function () {
    try {
      new Set()[METHOD_NAME](createSetLike(0));
      try {
        // late spec change, early WebKit ~ Safari 17.0 beta implementation does not pass it
        // https://github.com/tc39/proposal-set-methods/pull/88
        new Set()[METHOD_NAME](createSetLike(-1));
        return false;
      } catch (error2) {
        // `isSubsetOf` does not use `keys`
        if (METHOD_NAME !== 'isSubsetOf' && !setLikeKeysProtocolIsCorrect(METHOD_NAME)) return false;
        if (!callback) return true;
        // V8 ~ Chrome < 128 and NodeJS < 22.10 convert an infinite size of a set-like object to int32
        // https://issues.chromium.org/issues/351332634
        // V8 ~ Chrome < 130 and NodeJS < 24.0 convert a finite size of a set-like object to int32
        // https://issues.chromium.org/issues/365705851
        return callback(new Set([1, 2])[METHOD_NAME]({
          // 2 ** 32, converted to 0 like `Infinity` in V8 ~ Chrome < 128
          size: 4294967296,
          has: function () {
            return true;
          },
          keys: function () {
            throw new Error('e');
          }
        }));
      }
    } catch (error) {
      return false;
    }
  };
}
/* eslint-enable unicorn/no-collection-bracket-access -- end of dynamic Set method checks */

function createSetMethodTestShouldGetKeysBeforeCloning(METHOD_NAME) {
  return function () {
    var baseSet = new Set();
    var setLike = {
      size: 0,
      has: function () { return true; },
      keys: function () {
        return Object.defineProperty({}, 'next', {
          get: function () {
            baseSet.clear();
            baseSet.add(4);
            return function () {
              return { done: true };
            };
          }
        });
      }
    };
    var result = baseSet[METHOD_NAME](setLike);

    return result.size === 1 && result.values().next().value === 4;
  };
}

function NATIVE_RAW_JSON() {
  var unsafeInt = '9007199254740993';
  var raw = JSON.rawJSON(unsafeInt);
  return JSON.isRawJSON(raw) && JSON.stringify(raw) === unsafeInt;
}

function IMMEDIATE() {
  return setImmediate && clearImmediate && !(IS_BUN && (function () {
    var version = BUN_VERSION.split('.');
    return version.length < 3 || version[0] === '0' && (version[1] < 3 || version[1] === '3' && version[2] === '0');
  })());
}

function TIMERS() {
  return !(/MSIE .\./.test(USERAGENT) || IS_BUN && (function () {
    var version = BUN_VERSION.split('.');
    return version.length < 3 || version[0] === '0' && (version[1] < 3 || version[1] === '3' && version[2] === '0');
  })());
}

// Like iterators-core, find %IteratorPrototype% through array keys. Rhino gets Object.prototype here.
function hasCorrectIteratorPrototype(iterator, tag) {
  var getPrototypeOf = Object.getPrototypeOf;
  var keys = [].keys();
  var prototype = getPrototypeOf(getPrototypeOf(keys));
  var receiver = {};
  return 'next' in keys
    && prototype !== Object.prototype
    && getPrototypeOf(getPrototypeOf(iterator)) === prototype
    && prototype[Symbol.iterator].call(receiver) === receiver
    && iterator[Symbol.toStringTag] === tag;
}

// https://github.com/tc39/ecma262/pull/3467
function checkIteratorClosingOnEarlyError(METHOD_NAME, ExpectedError) {
  return function () {
    var CLOSED = false;
    try {
      Iterator.prototype[METHOD_NAME].call({
        next: function () { return { done: true }; },
        'return': function () { CLOSED = true; }
      }, -1);
    } catch (error) {
      // https://bugs.webkit.org/show_bug.cgi?id=291195
      if (!(error instanceof ExpectedError)) return;
    }
    return CLOSED;
  };
}

// https://issues.chromium.org/issues/336839115
function iteratorHelperThrowsErrorOnInvalidIterator(methodName, argument) {
  return function () {
    if (typeof Iterator == 'function' && Iterator.prototype[methodName]) try {
      Iterator.prototype[methodName].call({ next: null }, argument).next();
    } catch (error) {
      return true;
    }
  };
}

// the runner modules share data through `global` where it exists: with `-require`, each Rhino module has its own `this`
(typeof global != 'undefined' ? global : GLOBAL).tests = {
  // TODO: Remove this module from `core-js@4` since it's split to modules listed below
  'es.symbol': [SYMBOLS_SUPPORT, function () {
    var symbol = Symbol('stringify detection');
    return Object.getOwnPropertySymbols('qwe')
      && Symbol['for']
      && Symbol.keyFor
      && JSON.stringify([symbol]) === '[null]'
      && JSON.stringify({ a: symbol }) === '{}'
      && JSON.stringify(Object(symbol)) === '{}'
      && Symbol.prototype[Symbol.toPrimitive]
      && Symbol.prototype[Symbol.toStringTag];
  }],
  'es.symbol.constructor': SYMBOLS_SUPPORT,
  'es.symbol.description': function () {
    // eslint-disable-next-line symbol-description -- required for testing
    return Symbol('description detection').description === 'description detection' && Symbol().description === undefined;
  },
  'es.symbol.async-dispose': function () {
    var descriptor = Object.getOwnPropertyDescriptor(Symbol, 'asyncDispose');
    return descriptor.value && !descriptor.enumerable && !descriptor.configurable && !descriptor.writable;
  },
  'es.symbol.async-iterator': function () {
    return Symbol.asyncIterator;
  },
  'es.symbol.dispose': function () {
    var descriptor = Object.getOwnPropertyDescriptor(Symbol, 'dispose');
    return descriptor.value && !descriptor.enumerable && !descriptor.configurable && !descriptor.writable;
  },
  'es.symbol.for': SYMBOL_REGISTRY,
  'es.symbol.has-instance': [SYMBOLS_SUPPORT, function () {
    return Symbol.hasInstance;
  }],
  'es.symbol.is-concat-spreadable': [SYMBOLS_SUPPORT, function () {
    return Symbol.isConcatSpreadable;
  }],
  'es.symbol.iterator': [SYMBOLS_SUPPORT, function () {
    return Symbol.iterator;
  }],
  'es.symbol.key-for': SYMBOL_REGISTRY,
  'es.symbol.match': [SYMBOLS_SUPPORT, function () {
    return Symbol.match;
  }],
  'es.symbol.match-all': [SYMBOLS_SUPPORT, function () {
    return Symbol.matchAll;
  }],
  'es.symbol.replace': [SYMBOLS_SUPPORT, function () {
    return Symbol.replace;
  }],
  'es.symbol.search': [SYMBOLS_SUPPORT, function () {
    return Symbol.search;
  }],
  'es.symbol.species': [SYMBOLS_SUPPORT, function () {
    return Symbol.species;
  }],
  'es.symbol.split': [SYMBOLS_SUPPORT, function () {
    return Symbol.split;
  }],
  'es.symbol.to-primitive': [SYMBOLS_SUPPORT, function () {
    return Symbol.toPrimitive && Symbol.prototype[Symbol.toPrimitive];
  }],
  'es.symbol.to-string-tag': [SYMBOLS_SUPPORT, function () {
    return Symbol.toStringTag && Symbol.prototype[Symbol.toStringTag];
  }],
  'es.symbol.unscopables': [SYMBOLS_SUPPORT, function () {
    return Symbol.unscopables;
  }],
  'es.error.cause': function () {
    return new Error('e', { cause: 7 }).cause === 7
      && !('cause' in Error.prototype);
  },
  'es.error.is-error': function () {
    return PROTOTYPE_SETTING_AVAILABLE &&
      (typeof DOMException != 'function' || Error.isError(new DOMException('DOMException'))) &&
      Error.isError(new Error('Error', { cause: function () { /* empty */ } })) &&
      !Error.isError(Object.create(Error.prototype));
  },
  'es.error.to-string': function () {
    if (DESCRIPTORS) {
      // Chrome 32- incorrectly call accessor
      var object = Object.create(Object.defineProperty({}, 'name', { get: function () {
        return this === object;
      } }));
      if (Error.prototype.toString.call(object) !== 'true') return false;
    }
    // FF10- does not properly handle non-strings
    return Error.prototype.toString.call({ message: 1, name: 2 }) === '2: 1'
      // IE8 does not properly handle defaults
      && Error.prototype.toString.call({}) === 'Error';
  },
  'es.aggregate-error.constructor': function () {
    return typeof AggregateError == 'function';
  },
  'es.aggregate-error.cause': function () {
    return new AggregateError([1], 'e', { cause: 7 }).cause === 7
      && !('cause' in AggregateError.prototype);
  },
  'es.suppressed-error.constructor': function () {
    return typeof SuppressedError == 'function'
      && SuppressedError.length === 3
      && new SuppressedError(1, 2, 3, { cause: 4 }).cause !== 4;
  },
  'es.array.at': function () {
    return [].at && Array.prototype[Symbol.unscopables].at;
  },
  'es.array.concat': function () {
    var array1 = [];
    array1[Symbol.isConcatSpreadable] = false;

    var array2 = [];
    var constructor = array2.constructor = {};
    constructor[Symbol.species] = function () {
      return { foo: 1 };
    };

    // V8 < 6.2 skips the `length` of a result made by a species other than `Array`
    // https://github.com/v8/v8/commit/fafc3d5e6a4f950cb9bc5005cd76be3050255fa6
    var result = array2.concat();
    // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- @@species
    return array1.concat()[0] === array1 && result.foo === 1 && result.length === 0;
  },
  'es.array.copy-within': function () {
    // V8 4.5 - 4.6 loses inherited elements if the conversion of an argument shortens a packed array: https://codereview.chromium.org/1295433002
    if (Object.setPrototypeOf && Array.prototype.copyWithin) {
      var array = [1, 2, 3];
      Object.setPrototypeOf(array, { 2: 4 });
      Array.prototype.copyWithin.call(array, 0, { valueOf: function () {
        array.length = 2;
        return 1;
      } });
      if (array[1] !== 4 && '2' in array) return false;
    }
    return Array.prototype.copyWithin && Array.prototype[Symbol.unscopables].copyWithin
      // https://github.com/mozilla/rhino/issues/2655
      && 1 in Array.prototype.copyWithin.call({ 0: undefined, length: 2 }, 1, 0);
  },
  'es.array.every': createArrayIterationTest('every'),
  'es.array.fill': function () {
    try {
      Array.prototype.fill.call(Object.defineProperty({ length: 1 }, 0, { writable: false }));
      return false;
    } catch (error) { /* empty */ }
    // a negative length is tried only if the method stops on a non-writable element
    Array.prototype.fill.call(Object.defineProperty({ length: -1 }, 0, { writable: false }));
    return Array.prototype[Symbol.unscopables].fill;
  },
  'es.array.filter': createArrayMethodSpeciesTest('filter', [Boolean]),
  'es.array.find': function () {
    var SKIPS_HOLES = true;
    Array(1).find(function () { return SKIPS_HOLES = false; });
    return !SKIPS_HOLES && Array.prototype[Symbol.unscopables].find;
  },
  'es.array.find-index': function () {
    var SKIPS_HOLES = true;
    Array(1).findIndex(function () { return SKIPS_HOLES = false; });
    return !SKIPS_HOLES && Array.prototype[Symbol.unscopables].findIndex;
  },
  'es.array.find-last': function () {
    return [].findLast && Array.prototype[Symbol.unscopables].findLast;
  },
  'es.array.find-last-index': function () {
    return [].findLastIndex && Array.prototype[Symbol.unscopables].findLastIndex;
  },
  'es.array.flat': createArrayMethodSpeciesTest('flat'),
  'es.array.flat-map': [createArrayMethodSpeciesTest('flatMap', [Boolean]), function () {
    // https://github.com/mozilla/rhino/issues/2588
    // eslint-disable-next-line no-sparse-arrays -- testing
    return [1].flatMap(function () { return [, 1]; }).length === 1;
  }],
  'es.array.for-each': createArrayIterationTest('forEach'),
  'es.array.from': [SAFE_ITERATION_CLOSING_SUPPORT, ITERATOR_RESULT_CHECK_SUPPORT, createIteratorStepErrorsTest(function (iterable) {
    Array.from(iterable);
  }), createNextReadOnceTest(function (iterable) {
    Array.from(iterable);
  }), function () {
    // A non-callable `return` or a throwing getter must not replace the mapper error.
    // https://issues.chromium.org/issues/42200403
    // https://bugs.webkit.org/show_bug.cgi?id=212378
    var marker = {};
    var called;
    var iterator = {
      next: function () { return { done: !!called++ }; },
      'return': 1
    };
    iterator[Symbol.iterator] = function () { return this; };
    for (var i = 0; i < (DESCRIPTORS ? 2 : 1); i++) {
      called = 0;
      if (i) Object.defineProperty(iterator, 'return', { get: function () { throw iterator; } });
      try {
        Array.from(iterator, function () { throw marker; });
        return false;
      } catch (error) {
        if (error !== marker) return false;
      }
    }
    return true;
  }],
  'es.array.includes': function () {
    // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
    var nan = parseFloat('x');
    return Array(1).includes()
      && Array.prototype[Symbol.unscopables].includes
      // https://bugs.webkit.org/show_bug.cgi?id=309342
      // eslint-disable-next-line no-sparse-arrays -- testing
      && ![, 1].includes(undefined, 1)
      // eslint-disable-next-line unicorn/no-unnecessary-boolean-comparison -- require exactly false
      && [].includes(0, { valueOf: function () { throw 1; } }) === false
      // V8 5.4 - 7.1 finds `undefined` beyond the length of array-likes: https://issues.chromium.org/issues/41421698
      // V8 5.4 - 5.7 also truncates `fromIndex` to 32 bits: https://issues.chromium.org/issues/42209296
      && ![].includes.call({ length: 1 }, undefined, 1)
      // Hermes < 0.13 bug: https://github.com/meta/hermes/pull/1329
      && [nan].includes(-nan);
  },
  'es.array.index-of': function () {
    try {
      [].indexOf.call(null);
    } catch (error) {
      var correct = 1 / [1].indexOf(1, -0) > 0
        && [].indexOf(0, { valueOf: function () { throw 1; } }) === -1
        && [].indexOf.call({ 0: 0, length: -1 }, 0) === -1
        && [].indexOf.call({ 0: 0, 4294967296: 0, length: 4294967297 }, 0, 4294967296) === 4294967296;
      // V8 5.4 - 5.7 misses inherited elements if the conversion of `fromIndex` shortens the array: https://issues.chromium.org/issues/40087066
      if (correct && Object.setPrototypeOf) {
        var array = [0, 1];
        Object.setPrototypeOf(array, { 1: 2 });
        correct = [].indexOf.call(array, 2, { valueOf: function () {
          array.length = 1;
          return 0;
        } }) === 1 || !('1' in array);
      }
      return correct;
    }
  },
  'es.array.is-array': function () {
    return Array.isArray;
  },
  'es.array.iterator': [SYMBOLS_SUPPORT, function () {
    return [][Symbol.iterator] === [].values
      && [][Symbol.iterator].name === 'values'
      && hasCorrectIteratorPrototype([].entries(), 'Array Iterator')
      && [].keys().next()
      && [][Symbol.unscopables].keys
      && [][Symbol.unscopables].values
      && [][Symbol.unscopables].entries;
  }],
  'es.array.join': function () {
    try {
      if (!Object.prototype.propertyIsEnumerable.call(Object('z'), 0)) return false;
    } catch (error) {
      return false;
    }
    try {
      Array.prototype.join.call(null, '');
      return false;
    } catch (error) { /* empty */ }
    // https://github.com/v8/v8/commit/c4f39389ea2dad857a2415a783bc7fbc4bdf0f6b
    if (DESCRIPTORS) {
      var reads = 0;
      var object = Object.defineProperty({ length: 2 }, 0, { get: function () { return ++reads; } });
      if (Array.prototype.join.call(object, ',') !== '1,') return false;
    }
    return true;
  },
  'es.array.last-index-of': function () {
    try {
      [].lastIndexOf.call(null);
    } catch (error) {
      return 1 / [1].lastIndexOf(1, -0) > 0
        && [].lastIndexOf(0, { valueOf: function () { throw 1; } }) === -1
        && [1, 1].lastIndexOf(1, undefined) === 0
        && [].lastIndexOf.call({ 0: 0, length: -1 }, 0, 0) === -1
        && [].lastIndexOf.call({
          0: 0,
          2147483646: 0,
          4294967294: 0,
          4294967295: 0,
          4294967296: 0,
          length: 4294967297
        }, 0, 4294967296) === 4294967296;
    }
  },
  'es.array.map': createArrayMethodSpeciesTest('map', [Boolean]),
  'es.array.of': function () {
    function F() { /* empty */ }
    return Array.of.call(F) instanceof F;
  },
  'es.array.push': function () {
    if ([].push.call({ length: 0x100000000 }, 1) !== 4294967297) return false;
    try {
      Object.defineProperty([], 'length', { writable: false }).push();
      return false;
    } catch (error) {
      if (!(error instanceof TypeError)) return false;
    }
    // https://github.com/chakra-core/ChakraCore/blob/97e68c9174209413f621deb2f963941550ef6f22/lib/Runtime/Library/JavascriptArray.cpp#L5287-L5393
    var length = 0x1FFFFFFFFFFFFE;
    var object = { length: length };
    try {
      [].push.call(object, 1, 2);
    } catch (error) {
      return error instanceof TypeError && object.length === length && !(length in object) && !(length + 1 in object);
    }
    return false;
  },
  'es.array.reduce': createArrayIterationTest('reduce'),
  'es.array.reduce-right': createArrayIterationTest('reduceRight'),
  'es.array.reverse': function () {
    var test = [1, 2];
    if (String(test) === String(test.reverse())) return false;
    var object;
    var reverse = Array.prototype.reverse;
    if (!DESCRIPTORS) {
      object = { 0: 1, 1: 2, length: -4294967294 };
      reverse.call(object);
      return object[0] === 1;
    }
    // https://bugzilla.mozilla.org/show_bug.cgi?id=924058
    // https://bugs.webkit.org/show_bug.cgi?id=211205
    object = Object.defineProperty({ length: 2 }, 1, { get: function () { throw object; } });
    try {
      reverse.call(object);
      return false;
    } catch (error) {
      if (error !== object) return false;
    }
    object.length = -4294967294;
    reverse.call(object);
    object.length = 4294967297;
    Object.defineProperty(object, 4294967296, { get: function () { throw test; } });
    try {
      reverse.call(object);
      return false;
    } catch (error) {
      return error === test;
    }
  },
  'es.array.slice': [
    createArrayMethodSpeciesTest('slice'),
    createArrayMethodZeroLengthTest('slice', 0, -0),
    // Safari 10 passes 2 ** 32 - 1 to the species constructor instead of 0
    // https://github.com/WebKit/WebKit/commit/d53b2415a1a7dfbe9e4d46b9d12593c499d1c890
    createArrayMethodZeroLengthTest('slice', 1, 0),
    function () {
      // https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L6445-L6446
      // https://bugzilla.mozilla.org/show_bug.cgi?id=924058
      // https://bugs.webkit.org/show_bug.cgi?id=211205
      var result = [].slice.call({ length: 4294967298, 4294967295: 1, 4294967296: 2 }, 4294967295);
      return result[0] === 1 && result[1] === 2;
    }
  ],
  'es.array.some': createArrayIterationTest('some'),
  'es.array.sort': function () {
    function noop() { return 0; }
    var sort = Array.prototype.sort;
    try {
      sort.call(null);
    } catch (error1) {
      try {
        [1, 2, 3].sort(null);
      } catch (error2) {
        [1, 2, 3].sort(undefined);

        // https://github.com/mozilla/rhino/issues/2626
        if ([2, 1].sort(function () { return -0; })[0] !== 2) return false;

        // V8 < 7.6, Safari < 14.1 and Hermes move undefined even if the comparator throws
        var partial = [undefined, 2, 1];
        try {
          partial.sort(function () { throw partial; });
          return false;
        } catch (error3) {
          if (error3 !== partial || partial[0] !== undefined) return false;
        }

        // https://github.com/tc39/ecma262/pull/4103
        if (DESCRIPTORS) {
          var defineProperty = Object.defineProperty;
          var descriptor = { get: function () { throw new Error(); } };
          var singleArray = defineProperty([0], 0, descriptor);
          var singleObject = defineProperty({ length: 1 }, 0, descriptor);
          sort.call(singleArray);
          sort.call(singleArray, noop);
          sort.call(singleObject);
          sort.call(singleObject, noop);
        }

        var negative = { 0: 2, 1: 1, length: -4294967294 };
        if (DESCRIPTORS) Object.defineProperty(negative, 1, { get: function () { throw negative; } });
        sort.call(negative, function (x, y) { return x - y; });
        if (negative[0] !== 2) return false;

        // stable sort
        var array = [];
        var result = '';
        var code, chr, value, index;

        // generate an array with more 512 elements (Chakra and old V8 fails only in this case)
        for (code = 65; code < 76; code++) {
          chr = String.fromCharCode(code);
          switch (code) {
            case 66: case 69: case 70: case 72: value = 3; break;
            case 68: case 71: value = 4; break;
            default: value = 2;
          }
          for (index = 0; index < 47; index++) {
            array.push({ k: chr + index, v: value });
          }
        }

        array.sort(function (a, b) { return b.v - a.v; });

        for (index = 0; index < array.length; index++) {
          chr = array[index].k.charAt(0);
          if (result.charAt(result.length - 1) !== chr) result += chr;
        }

        return result === 'DGBEFHACIJK';
      }
    }
  },
  'es.array.species': [SYMBOLS_SUPPORT, function () {
    return Array[Symbol.species];
  }],
  // Test a nonzero deletion count. With no arguments, Rhino 1.9.0 - 1.9.3 also discards the species result.
  // https://github.com/mozilla/rhino/issues/2589
  // The -0 test also catches Safari 10 - 13 skipping the species result's length.
  // https://bugs.webkit.org/show_bug.cgi?id=212285
  'es.array.splice': [createArrayMethodSpeciesTest('splice', [Boolean]), createArrayMethodZeroLengthTest('splice', 0, -0), function () {
    // V8 5.1 - 7.0 sets the species result's length before copying the deleted elements.
    // https://github.com/v8/v8/blob/7.0-lkgr/src/js/array.js#L511-L526
    // ChakraCore sets the species result's length after the shift.
    // https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L7822-L7869
    var array = [1, 2];
    var writes = 0;
    var inOrder;
    var constructor = array.constructor = {};
    constructor[Symbol.species] = function () {
      return Object.defineProperty({}, 'length', { set: function () {
        writes++;
        // eslint-disable-next-line no-prototype-builtins -- safe
        inOrder = this.hasOwnProperty(0) && array.length === 2 && array[0] === 1;
      } });
    };
    [].splice.call(array, 0, 1);
    return writes === 1 && inOrder;
  }, function () {
    // https://issues.chromium.org/issues/42210878#comment18
    var O = createSpliceTestObject();
    var length = O.length;
    try {
      [].splice.call(O, -1, 1, 0, 0);
    } catch (error) {
      return error instanceof TypeError && O.length === length && !(length - 1 in O) && !(length in O);
    }
  }],
  'es.array.to-reversed': function () {
    return [].toReversed && Array.prototype[Symbol.unscopables].toReversed;
  },
  'es.array.to-sorted': function () {
    // V8 uses `SetProperty` instead of `CreateDataPropertyOrThrow` for length 1 (and lengths above `kMaxFastArrayLength`).
    // Probing with an indexed accessor on `Array.prototype` or `Object.prototype` invalidates V8's `NoElements` protector.
    // https://issues.chromium.org/issues/572892457
    if (V8_VERSION ? V8_VERSION >= 106 : IS_CLOUDFLARE_OR_GAS) return;
    // https://github.com/mozilla/rhino/issues/2626
    return [].toSorted && Array.prototype[Symbol.unscopables].toSorted
      && [2, 1].toSorted(function () { return -0; })[0] === 2;
  },
  'es.array.to-spliced': function () {
    // https://issues.chromium.org/issues/587994321
    var O = createSpliceTestObject();
    var toSpliced = [].toSpliced;
    var from = O.length - 2;
    O[from] = 1;
    O[from + 1] = 2;
    var result = toSpliced.call(O, 0, from, 0, 0, 0, 0);
    if (result.length !== 6 || result[4] !== 1 || result[5] !== 2) return false;
    // https://bugs.webkit.org/show_bug.cgi?id=320830
    function throwsOn(args, ErrorConstructor) {
      try {
        toSpliced.apply(O, args);
      } catch (error) { return error instanceof ErrorConstructor; }
    }
    return throwsOn([], RangeError)
      && throwsOn([-1, 1, 0, 0], TypeError)
      && Array.prototype[Symbol.unscopables].toSpliced;
  },
  'es.array.unscopables.flat': function () {
    return Array.prototype[Symbol.unscopables].flat;
  },
  'es.array.unscopables.flat-map': function () {
    return Array.prototype[Symbol.unscopables].flatMap;
  },
  'es.array.unshift': function () {
    var touched = false;
    function accessor() { touched = true; }
    if ([].unshift(0) !== 1) return false;
    try {
      Object.defineProperty([], 'length', { writable: false }).unshift();
    } catch (error) {
      if (!(error instanceof TypeError)) return false;
      [].unshift.call(Object.defineProperty({ length: 1 }, 0, { get: accessor, set: accessor }));
      // an engine that moves elements without arguments would iterate up to a huge length
      return !touched && [].unshift.call({ length: 0x100000000 }) === 4294967296;
    }
  },
  'es.array.with': function () {
    // Incorrect exception thrown when index coercion fails in Firefox
    try {
      []['with']({ valueOf: function () { throw 4; } }, null);
    } catch (error) {
      return error === 4;
    }
  },
  'es.array-buffer.constructor': [ARRAY_BUFFER_SUPPORT, function () {
    try {
      return !ArrayBuffer(1);
    } catch (error) { /* empty */ }
    try {
      return !new ArrayBuffer(-1);
    } catch (error) { /* empty */ }
    new ArrayBuffer();
    new ArrayBuffer(1.5);
    new ArrayBuffer(NaN);
    return ArrayBuffer.length === 1 && ArrayBuffer.name === 'ArrayBuffer';
  }, function () {
    return ArrayBuffer[Symbol.species] === ArrayBuffer;
  }, function () {
    return ArrayBuffer.prototype[Symbol.toStringTag] === 'ArrayBuffer';
  }],
  'es.array-buffer.is-view': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return ArrayBuffer.isView;
  }],
  'es.array-buffer.slice': [ARRAY_BUFFER_SUPPORT, function () {
    // FF < 46, NodeJS 0.11.0-0.11.3 and Safari < 12.1 take `undefined` as 0;
    // Rhino adds `byteLength` to negative fractional indices before truncating toward zero
    // https://github.com/mozilla/rhino/issues/2684
    var sliced = new ArrayBuffer(2).slice(-0.5, undefined);
    // Rhino < 1.8 also loses the prototype of the result
    return Object.getPrototypeOf(sliced) === ArrayBuffer.prototype && sliced.byteLength === 2;
  }, function () {
    // V8 ~ Chrome < 52 and Safari < 14.1 return an empty buffer for a detached one
    if (typeof MessageChannel == 'undefined') return true;
    var buffer = new ArrayBuffer(1);
    var channel = new MessageChannel();
    try {
      channel.port1.postMessage(null, [buffer]);
    } catch (error) {
      return true;
    } finally {
      channel.port1.close();
      channel.port2.close();
    }
    if (buffer.byteLength) return true;
    try {
      buffer.slice();
    } catch (error) {
      return true;
    }
  }],
  'es.array-buffer.detached': function () {
    return 'detached' in ArrayBuffer.prototype;
  },
  'es.array-buffer.transfer': function () {
    return !ARRAY_BUFFER_TRANSFER_BUG && ArrayBuffer.prototype.transfer;
  },
  'es.array-buffer.transfer-to-fixed-length': function () {
    return !ARRAY_BUFFER_TRANSFER_BUG && ArrayBuffer.prototype.transferToFixedLength;
  },
  'es.data-view.constructor': [ARRAY_BUFFER_SUPPORT, function () {
    return DataView.length === 1;
  }, function () {
    // NodeJS 0.11.4 and iOS Safari 7.x truncate large values incorrectly.
    var view = new DataView(new ArrayBuffer(4));
    view.setInt8(0, 2147483648);
    view.setInt8(1, 2147483649);
    if (view.getInt8(0) || !view.getInt8(1)) return false;
    // Getters and setters must accept omitted arguments.
    view.setInt32();
    return view.getInt32() === 0;
  }, function () {
    // V8 ~ Chrome 50-53 follows ES2015: accepts a negative `byteLength` and rejects a non-integer `byteOffset`
    try {
      new DataView(new ArrayBuffer(1), 0, -1);
    } catch (error) {
      return true;
    }
  }, function () {
    // V8 3.20-3.31 stores `-0` in both `byteOffset` and `byteLength`, V8 4.1-4.9 only in `byteLength`
    var view = new DataView(new ArrayBuffer(1), -0.5, -0.5);
    return 1 / view.byteOffset > 0 && 1 / view.byteLength > 0;
  }, function () {
    return DataView.prototype[Symbol.toStringTag] === 'DataView';
  }],
  'es.data-view.get-float16': [ARRAY_BUFFER_SUPPORT, function () {
    return DataView.prototype.getFloat16;
  }],
  'es.data-view.set-float16': [ARRAY_BUFFER_SUPPORT, function () {
    return DataView.prototype.setFloat16;
  }],
  'es.date.get-year': function () {
    return new Date(16e11).getYear() === 120;
  },
  // TODO: Remove from `core-js@4`
  'es.date.now': function () {
    return Date.now;
  },
  'es.date.set-year': function () {
    return Date.prototype.setYear;
  },
  'es.date.to-gmt-string': function () {
    return Date.prototype.toGMTString;
  },
  'es.date.to-iso-string': function () {
    try {
      new Date(NaN).toISOString();
    } catch (error) {
      return new Date(-5e13 - 1).toISOString() === '0385-07-25T07:06:39.999Z';
    }
  },
  'es.date.to-json': function () {
    return new Date(NaN).toJSON() === null
      && Date.prototype.toJSON.call({ toISOString: function () { return 1; } }) === 1;
  },
  'es.date.to-primitive': [SYMBOLS_SUPPORT, function () {
    return Date.prototype[Symbol.toPrimitive];
  }],
  // TODO: Remove from `core-js@4`
  'es.date.to-string': function () {
    return new Date(NaN).toString() === 'Invalid Date';
  },
  'es.disposable-stack.constructor': function () {
    return typeof DisposableStack == 'function';
  },
  'es.escape': function () {
    return escape;
  },
  'es.function.bind': function () {
    var test = function () { /* empty */ }.bind();
    // eslint-disable-next-line no-prototype-builtins -- safe
    return typeof test == 'function' && !test.hasOwnProperty('prototype');
  },
  'es.function.has-instance': [SYMBOLS_SUPPORT, function () {
    return Symbol.hasInstance in Function.prototype;
  }],
  'es.function.name': function () {
    return 'name' in Function.prototype;
  },
  'es.global-this': function () {
    return globalThis;
  },
  'es.iterator.constructor': function () {
    try {
      Iterator({});
    } catch (error) {
      return typeof Iterator == 'function'
        && Iterator.prototype === Object.getPrototypeOf(Object.getPrototypeOf([].values()))
        && Iterator.prototype[Symbol.toStringTag] === 'Iterator'
        && Iterator.prototype.constructor === Iterator
        // the first V8 iterator helpers have data properties instead of the accessors
        && Object.getOwnPropertyDescriptor(Iterator.prototype, Symbol.toStringTag).get
        && Object.getOwnPropertyDescriptor(Iterator.prototype, 'constructor').get;
    }
  },
  'es.iterator.chunks': function () {
    return Iterator.prototype.chunks;
  },
  // https://issues.chromium.org/issues/580293064
  'es.iterator.concat': createIteratorStepErrorsTest(function (iterable) {
    Iterator.concat(iterable).next();
  }),
  'es.iterator.dispose': function () {
    return [].keys()[Symbol.dispose];
  },
  'es.iterator.drop': [
    iteratorHelperThrowsErrorOnInvalidIterator('drop', 0),
    checkIteratorClosingOnEarlyError('drop', RangeError),
    function () {
      try {
        Iterator.prototype.drop.call({
          next: function () { return { done: true }; }
        }, 0x20000000000000);
      } catch (error) {
        return error instanceof RangeError;
      }
    }
  ],
  'es.iterator.every': checkIteratorClosingOnEarlyError('every', TypeError),
  'es.iterator.filter': [
    iteratorHelperThrowsErrorOnInvalidIterator('filter', function () { /* empty */ }),
    checkIteratorClosingOnEarlyError('filter', TypeError)
  ],
  'es.iterator.find': checkIteratorClosingOnEarlyError('find', TypeError),
  'es.iterator.flat-map': [
    iteratorHelperThrowsErrorOnInvalidIterator('flatMap', function () { /* empty */ }),
    checkIteratorClosingOnEarlyError('flatMap', TypeError),
    // Should not throw an error for an iterator without `return` method. Fixed in Safari 26.2
    // https://bugs.webkit.org/show_bug.cgi?id=297532
    function () {
      return [1].values()
        .flatMap(function () { return [1]; })
        .find(function () { return true; }) === 1;
    }
  ],
  'es.iterator.for-each': checkIteratorClosingOnEarlyError('forEach', TypeError),
  'es.iterator.from': function () {
    Iterator.from({ 'return': null })['return']();
    return true;
  },
  'es.iterator.includes': function () {
    return Iterator.prototype.includes;
  },
  'es.iterator.join': function () {
    return Iterator.prototype.join;
  },
  'es.iterator.map': [
    iteratorHelperThrowsErrorOnInvalidIterator('map', function () { /* empty */ }),
    checkIteratorClosingOnEarlyError('map', TypeError)
  ],
  'es.iterator.reduce': [checkIteratorClosingOnEarlyError('reduce', TypeError), function () {
    // fails on undefined initial parameter
    // https://bugs.webkit.org/show_bug.cgi?id=291651
    [].keys().reduce(function () { /* empty */ }, undefined);
    return true;
  }],
  'es.iterator.some': checkIteratorClosingOnEarlyError('some', TypeError),
  'es.iterator.take': [
    iteratorHelperThrowsErrorOnInvalidIterator('take', 1),
    checkIteratorClosingOnEarlyError('take', RangeError),
    function () {
      try {
        Iterator.prototype.take.call({
          next: function () { return { done: true }; }
        }, 0x20000000000000);
      } catch (error) {
        return error instanceof RangeError;
      }
    }
  ],
  'es.iterator.to-array': function () {
    return Iterator.prototype.toArray;
  },
  'es.iterator.windows': function () {
    return Iterator.prototype.windows;
  },
  'es.iterator.zip': function () {
    return Iterator.zip;
  },
  'es.iterator.zip-keyed': function () {
    return Iterator.zipKeyed;
  },
  'es.json.is-raw-json': NATIVE_RAW_JSON,
  'es.json.parse': function () {
    if (UNSAFE_JSON_PARSE) return false;
    var unsafeInt = '9007199254740993';
    var source;
    JSON.parse(unsafeInt, function (key, value, context) {
      source = context.source;
    });
    if (source !== unsafeInt || 1 / JSON.parse('-0 \t') !== -Infinity) return false;
    // V8 ~ Chrome 128-155, https://issues.chromium.org/issues/521080746
    if (!JSON.parse('{"`":0,"\\t":{"`":0,"\\\\":0}}')['\t']) return false;
    // V8 ~ Chrome 114-130 can keep the source of a replaced number, https://issues.chromium.org/issues/367752279
    // it depends on the state of the engine, so it can't be detected
    if (V8_VERSION >= 114 && V8_VERSION < 131) return false;
    // IE accepts `01`, Hermes - `1.`, ChakraCore - `- 1`
    var malformedNumbers = ['01', '1.', '- 1'];
    for (var i = 0; i < malformedNumbers.length; i++) {
      try {
        JSON.parse(malformedNumbers[i]);
        return false;
      } catch (error) { /* expected */ }
    }
    return true;
  },
  'es.json.raw-json': NATIVE_RAW_JSON,
  'es.json.stringify': [NATIVE_RAW_JSON, SYMBOLS_SUPPORT, function () {
    var symbol = Symbol('stringify detection');
    return JSON.stringify([symbol]) === '[null]'
      && JSON.stringify({ a: symbol }) === '{}'
      && JSON.stringify(Object(symbol)) === '{}'
      && JSON.stringify('\uDF06\uD834') === '"\\udf06\\ud834"'
      && JSON.stringify('\uDEAD') === '"\\udead"';
  }],
  'es.json.to-string-tag': [SYMBOLS_SUPPORT, function () {
    return JSON[Symbol.toStringTag];
  }],
  'es.map.constructor': [SAFE_ITERATION_CLOSING_SUPPORT, createIteratorStepErrorsTest(function (iterable) {
    new Map(iterable);
  }), createNextReadOnceTest(function (iterable) {
    new Map(iterable);
  }), function () {
    var called = 0;
    var iterable = {
      next: function () {
        return { done: !!called++, value: [1, 2] };
      }
    };
    iterable[Symbol.iterator] = function () {
      return this;
    };

    var map = new Map(iterable);
    var iterator = map[Symbol.iterator]();
    // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
    var nan = parseFloat('x');
    // a zero created at runtime: `0 / 0` is a negative NaN on x86
    var zero = new Map().size;
    // V8 ~ Chrome 42- fails on -0 and Chrome 41- on NaN from arithmetic, only with 5+ elements
    var filled = new Map();
    for (var i = 0; i < 5; i++) filled.set(i, i);
    filled.set(nan, 5);
    return map.forEach
      && iterator.next()
      && map.get(1) === 2
      && map.set(-0, 3) === map
      && map.has(0)
      // Hermes < 0.13 bug: https://github.com/meta/hermes/pull/1329
      // Safari < 13 bug: https://bugs.webkit.org/show_bug.cgi?id=197362
      && map.set(nan, 4) === map
      && map.has(-nan)
      // Hermes 0.13 and React Native < 0.79 on x86 bug: https://github.com/facebook/hermes/commit/c908a05d2823b757c53a6f758683e0756a9883c5
      && map.has(zero / zero)
      && filled.has(-0)
      && filled.has(zero / zero)
      && map[Symbol.toStringTag]
      && hasCorrectIteratorPrototype(iterator, 'Map Iterator')
      && Map[Symbol.species] === Map;
  }],
  'es.map.group-by': function () {
    // https://bugs.webkit.org/show_bug.cgi?id=271524
    return Map.groupBy('ab', function (it) {
      return it;
    }).get('a').length === 1;
  },
  'es.map.get-or-insert': function () {
    return Map.prototype.getOrInsert;
  },
  'es.map.get-or-insert-computed': function () {
    return Map.prototype.getOrInsertComputed;
  },
  'es.math.acosh': function () {
    // V8 bug: https://issues.chromium.org/issues/42206824
    return Math.floor(Math.acosh(Number.MAX_VALUE)) === 710
      // Tor Browser bug: Math.acosh(Infinity) -> NaN
      // eslint-disable-next-line math/no-static-infinity-calculations -- testing
      && Math.acosh(Infinity) === Infinity
      // FF < 48 bug: https://bugzilla.mozilla.org/show_bug.cgi?id=933257
      && Math.acosh(1.000001) === 0.00141421344446382;
  },
  'es.math.asinh': function () {
    // eslint-disable-next-line math/no-static-infinity-calculations -- testing
    return 1 / Math.asinh(0) > 0 && Math.abs(Math.asinh(1e-8) - 1e-8) < 1e-16
      // FF < 48 bug: https://bugzilla.mozilla.org/show_bug.cgi?id=933257
      && Math.asinh(0.001) === 0.0009999998333334083;
  },
  'es.math.atanh': function () {
    // eslint-disable-next-line math/no-static-infinity-calculations -- testing
    return 1 / Math.atanh(-0) < 0
      // V8 ~ Chrome < 53 and Rhino < 1.9.2 bug: https://issues.chromium.org/issues/42206569
      // https://github.com/mozilla/rhino/pull/2522
      && Math.atanh(1e-20) === 1e-20
      // FF < 48 bug: https://bugzilla.mozilla.org/show_bug.cgi?id=933257
      && Math.atanh(0.001) === 0.0010000003333335333;
  },
  'es.math.cbrt': function () {
    return Math.cbrt(27) === 3 && Math.cbrt(64) === 4;
  },
  'es.math.clz32': function () {
    // Rhino < 1.7.15 bug: https://github.com/mozilla/rhino/pull/1430
    return Math.clz32 && Math.clz32(8) === 28;
  },
  'es.math.cosh': function () {
    // V8 ~ Chrome < 53 bug
    return Math.cosh(710.4758600739439) !== Infinity;
  },
  'es.math.expm1': function () {
    // Old FF bug
    // eslint-disable-next-line no-loss-of-precision -- required for old engines
    return Math.expm1(10) <= 22025.465794806719 && Math.expm1(10) >= 22025.4657948067165168
      // FF < 48 bug: https://bugzilla.mozilla.org/show_bug.cgi?id=933257
      && Math.expm1(1e-5) === 0.000010000050000166668
      // Tor Browser bug
      && Math.expm1(-2e-17) === -2e-17;
  },
  'es.math.fround': function () {
    return Math.fround;
  },
  'es.math.f16round': function () {
    // Rhino < 1.9.2 bug: https://github.com/mozilla/rhino/pull/2522
    return Math.f16round && Math.f16round(3.0517578125e-5) === 3.0517578125e-5;
  },
  'es.math.hypot': function () {
    // eslint-disable-next-line math/no-static-infinity-calculations -- testing
    return Math.hypot && Math.hypot(Infinity, NaN) === Infinity
      // Rhino < 1.9.2 bug: https://github.com/mozilla/rhino/pull/2522
      && Math.hypot(1e300) !== Infinity;
  },
  'es.math.imul': function () {
    return Math.imul(0xFFFFFFFF, 5) === -5 && Math.imul.length === 2;
  },
  'es.math.log10': function () {
    // V8 ~ Chrome < 41 bug: https://issues.chromium.org/issues/42206893
    return Math.log10(1e15) === 15
      // V8 ~ Chrome 41-43 bug
      && Math.log10(0.9999999999999999) !== 0;
  },
  'es.math.log1p': function () {
    // V8 ~ Chrome < 39 bug: https://issues.chromium.org/issues/42206797
    // FF < 48 bug: https://bugzilla.mozilla.org/show_bug.cgi?id=933257
    return Math.log1p(0.01) === 0.009950330853168083;
  },
  'es.math.log2': function () {
    // V8 ~ Chrome < 41 and Rhino < 1.9.2 bug: https://issues.chromium.org/issues/42206893
    // https://github.com/mozilla/rhino/pull/2522
    return Math.log2(8) === 3
      // FF < 48 bug: https://bugzilla.mozilla.org/show_bug.cgi?id=933257
      && Math.log2(536870912) === 29;
  },
  'es.math.sign': function () {
    return Math.sign;
  },
  'es.math.sinh': function () {
    return Math.sinh(-2e-17) === -2e-17
      // V8 ~ Chrome < 53 bug
      && Math.sinh(710.4758600739439) !== Infinity;
  },
  'es.math.sum-precise': function () {
    // https://github.com/WebKit/WebKit/pull/65558#issuecomment-6148380781
    if (Math.sumPrecise([-1]) !== -1 || Math.sumPrecise([-Number.MAX_VALUE]) !== -Number.MAX_VALUE) return false;
    if (!PROTOTYPE_SETTING_AVAILABLE) return true;
    var setPrototypeOf = Object.setPrototypeOf || function (object, prototype) {
      // eslint-disable-next-line no-proto -- required for testing
      object.__proto__ = prototype;
      return object;
    };
    // https://issues.chromium.org/issues/500536164
    try {
      Math.sumPrecise(setPrototypeOf([1], {}));
      return false;
    } catch (error) {
      if (!(error instanceof TypeError)) return false;
    }
    // https://issues.chromium.org/issues/572987948
    var prototype = {};
    prototype[Symbol.iterator] = function () { return this; };
    try {
      Math.sumPrecise(setPrototypeOf([1][Symbol.iterator](), prototype));
    } catch (error) {
      return error instanceof TypeError;
    }
  },
  'es.math.tanh': function () {
    // V8 ~ Chrome < 48 bug: https://issues.chromium.org/issues/41480547
    return Math.tanh(710) === 1;
  },
  'es.math.to-string-tag': function () {
    return Math[Symbol.toStringTag];
  },
  'es.math.trunc': function () {
    return Math.trunc;
  },
  'es.number.constructor': function () {
    // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
    return Number(' 0o1') && Number('0b1') && !Number('+0x1') && !Number('\u180E1');
  },
  'es.number.epsilon': function () {
    return Number.EPSILON;
  },
  'es.number.is-finite': function () {
    return Number.isFinite;
  },
  'es.number.is-integer': function () {
    return Number.isInteger;
  },
  'es.number.is-nan': function () {
    return Number.isNaN;
  },
  'es.number.is-safe-integer': function () {
    return Number.isSafeInteger;
  },
  'es.number.max-safe-integer': function () {
    return Number.MAX_SAFE_INTEGER;
  },
  'es.number.min-safe-integer': function () {
    return Number.MIN_SAFE_INTEGER;
  },
  'es.number.parse-float': function () {
    try {
      parseFloat(Object(Symbol.iterator));
    } catch (error) {
      return Number.parseFloat === parseFloat
        && 1 / parseFloat(WHITESPACES + '-0') === -Infinity
        // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
        && !parseFloat('\u180E1');
    }
  },
  'es.number.parse-int': function () {
    try {
      parseInt(Object(Symbol.iterator));
    } catch (error) {
      return Number.parseInt === parseInt
        && parseInt(WHITESPACES + '08') === 8
        && parseInt(WHITESPACES + '0x16') === 22
        // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
        && !parseInt('\u180E1');
    }
  },
  'es.number.to-exponential': function () {
    try {
      1.0.toExponential(Infinity);
    } catch (error) {
      try {
        1.0.toExponential(-Infinity);
      } catch (error2) {
        Infinity.toExponential(Infinity);
        NaN.toExponential(Infinity);
        1.0.toExponential(100);
        // Rhino 1.8.0-; 2.5e-323 is computed, Bun 0.1.1 parses subnormal literals as zero
        return (5 * Number.MIN_VALUE).toExponential() === '2.5e-323'
          && (5 * Number.MIN_VALUE).toExponential(0) === '2e-323'
          && (-6.9e-11).toExponential(4) === '-6.9000e-11'
          && 1.255.toExponential(2) === '1.25e+0'
          // Chakra-based Edge
          && 0.35.toExponential(0) === '3e-1'
          // FF86-, V8 ~ Chrome 49-50
          && (12345).toExponential(3) === '1.235e+4'
          && (25).toExponential(0) === '3e+1';
      }
    }
  },
  'es.number.to-fixed': function () {
    try {
      Number.prototype.toFixed.call({});
    } catch (error) {
      1.0.toFixed(100);
      return 0.00008.toFixed(3) === '0.000'
        && 0.9.toFixed(0) === '1'
        && 1.255.toFixed(2) === '1.25'
        && 1000000000000000128.0.toFixed(0) === '1000000000000000128'
        // Rhino 1.8.0-; 5.054e-321 is computed, Bun 0.1.1 parses subnormal literals as zero
        && (1023 * Number.MIN_VALUE).toFixed(0) === '0';
    }
  },
  'es.number.to-precision': function () {
    try {
      Number.prototype.toPrecision.call({});
    } catch (error) {
      Infinity.toPrecision(Infinity);
      NaN.toPrecision(Infinity);
      1.0.toPrecision(100);
      return 1.0.toPrecision(undefined) === '1'
        // IE11-, Chakra-based Edge
        && 1.255.toPrecision(3) === '1.25'
        // FF86-
        && (12345).toPrecision(4) === '1.235e+4'
        && (25).toPrecision(1) === '3e+1'
        // Rhino 1.8.1+
        && 0.03125.toPrecision(21) === '0.0312500000000000000000'
        // Rhino 1.8.0-; 2.5e-323 is computed, Bun 0.1.1 parses subnormal literals as zero
        && (5 * Number.MIN_VALUE).toPrecision(1) === '2e-323';
    }
  },
  'es.object.assign': function () {
    if (!OBJECT_ENUMERATION_SUPPORT('assign')) return false;
    // Safari 12-14 ignores failed addition of properties to non-extensible targets
    // https://bugs.webkit.org/show_bug.cgi?id=220712
    // Firefox 36-38 continues copying properties after an error
    // https://bugzilla.mozilla.org/show_bug.cgi?id=1103344
    var target = Object.create(null);
    target.b = 0;
    Object.preventExtensions(target);
    try {
      Object.assign(target, { a: 1, b: 1 });
      return false;
    } catch (error) {
      if (target.b !== 0) return false;
    }
    var A = {};
    var B = {};
    var symbol = Symbol('assign detection');
    var alphabet = 'abcdefghijklmnopqrst';
    A[symbol] = 7;
    alphabet.split('').forEach(function (chr) { B[chr] = chr; });
    return Object.assign({}, A)[symbol] === 7 && Object.keys(Object.assign({}, B)).join('') === alphabet;
  },
  // TODO: Remove from `core-js@4`
  'es.object.create': function () {
    return Object.create;
  },
  'es.object.define-getter': function () {
    return OBJECT_DEFINE_ACCESSOR_SUPPORT('__defineGetter__');
  },
  'es.object.define-properties': [DESCRIPTORS_SUPPORT, V8_PROTOTYPE_DEFINE_BUG, function () {
    return Object.defineProperties;
  }],
  'es.object.define-property': [DESCRIPTORS_SUPPORT, V8_PROTOTYPE_DEFINE_BUG],
  'es.object.define-setter': function () {
    return OBJECT_DEFINE_ACCESSOR_SUPPORT('__defineSetter__');
  },
  'es.object.entries': function () {
    return OBJECT_ENUMERATION_SUPPORT('entries');
  },
  'es.object.freeze': function () {
    return Object.freeze(true) && !Object.getOwnPropertyDescriptor(Object.freeze(Object.seal([])), 'length').writable;
  },
  // https://issues.chromium.org/issues/585348296
  // https://github.com/mozilla/rhino/issues/2627
  'es.object.from-entries': [createIteratorStepErrorsTest(function (iterable) {
    Object.fromEntries(iterable);
  }), createNextReadOnceTest(function (iterable) {
    Object.fromEntries(iterable);
  })],
  'es.object.get-own-property-descriptor': [DESCRIPTORS_SUPPORT, function () {
    var get = Object.getOwnPropertyDescriptor;
    return get('qwe', '0') && get([1], [0]);
  }],
  'es.object.get-own-property-descriptors': function () {
    return Object.getOwnPropertyDescriptors;
  },
  'es.object.get-own-property-names': function () {
    return Object.getOwnPropertyNames('qwe');
  },
  'es.object.get-own-property-symbols': [SYMBOLS_SUPPORT, function () {
    return Object.getOwnPropertySymbols('qwe');
  }],
  'es.object.get-prototype-of': function () {
    return Object.getPrototypeOf('qwe');
  },
  'es.object.group-by': function () {
    // https://bugs.webkit.org/show_bug.cgi?id=271524
    return Object.groupBy('ab', function (it) {
      return it;
    }).a.length === 1;
  },
  'es.object.has-own': function () {
    return Object.hasOwn('a', 0);
  },
  'es.object.is': function () {
    // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
    var nan = parseFloat('x');
    // Rhino 1.7.13-1.9.3 bug: https://github.com/mozilla/rhino/pull/2469
    return Object.is(Object.is.length, +Object.is.length)
      // Hermes < 0.13 bug: https://github.com/meta/hermes/pull/1329
      && Object.is(nan, -nan);
  },
  'es.object.is-extensible': function () {
    return !Object.isExtensible('qwe');
  },
  'es.object.is-frozen': function () {
    if (!Object.isFrozen('qwe') || Object.isFrozen(Object.seal([]))) return false;
    if (typeof Symbol == 'function') {
      var object = {};
      object[Symbol('s')] = 1;
      if (Object.isFrozen(Object.seal(object))) return false;
    }
    return true;
  },
  'es.object.is-sealed': function () {
    if (!Object.isSealed('qwe')) return false;
    if (typeof Symbol == 'function') {
      var object = {};
      object[Symbol('s')] = 1;
      if (Object.isSealed(Object.preventExtensions(object))) return false;
    }
    return true;
  },
  'es.object.keys': function () {
    return Object.keys('qwe');
  },
  'es.object.lookup-getter': OBJECT_PROTOTYPE_ACCESSORS_SUPPORT,
  'es.object.lookup-setter': [OBJECT_PROTOTYPE_ACCESSORS_SUPPORT, SYMBOLS_SUPPORT],
  'es.object.prevent-extensions': function () {
    return Object.preventExtensions(true);
  },
  'es.object.proto': function () {
    // Deno 2.9+ patch this accessor, so we can't use `in` for feature detection;
    // a computed key like in the module: Rhino < 1.9 supports only `{}.__proto__`
    var PROTO = '__proto__';
    return {}[PROTO] === Object.prototype;
  },
  'es.object.seal': function () {
    return Object.seal(true);
  },
  'es.object.set-prototype-of': function () {
    return Object.setPrototypeOf;
  },
  'es.object.to-string': [SYMBOLS_SUPPORT, function () {
    var O = {};
    O[Symbol.toStringTag] = 'foo';
    return String(O) === '[object foo]';
  }],
  'es.object.values': function () {
    return OBJECT_ENUMERATION_SUPPORT('values');
  },
  'es.parse-float': function () {
    try {
      parseFloat(Object(Symbol.iterator));
    } catch (error) {
      return 1 / parseFloat(WHITESPACES + '-0') === -Infinity
        // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
        && !parseFloat('\u180E1');
    }
  },
  'es.parse-int': function () {
    try {
      parseInt(Object(Symbol.iterator));
    } catch (error) {
      return parseInt(WHITESPACES + '08') === 8
        && parseInt(WHITESPACES + '0x16') === 22
        // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
        && !parseInt('\u180E1');
    }
  },
  // TODO: Remove this module from `core-js@4` since it's split to modules listed below
  'es.promise': [PROMISES_SUPPORT, PROMISE_SPECIES_AND_TAG_SUPPORT],
  'es.promise.constructor': [PROMISES_SUPPORT, PROMISE_SPECIES_AND_TAG_SUPPORT],
  'es.promise.all': [PROMISES_SUPPORT, SAFE_ITERATION_CLOSING_SUPPORT, PROMISE_STATICS_ITERATION, function () {
    return Promise.all;
  }],
  'es.promise.all-settled': [PROMISES_SUPPORT, SAFE_ITERATION_CLOSING_SUPPORT, PROMISE_STATICS_ITERATION, function () {
    // Rhino adds a leading space to the status of rejected promises
    // https://github.com/mozilla/rhino/issues/2624
    var result;
    function FakePromise(exec) {
      exec(function (value) { result = value; }, function () { /* empty */ });
    }
    FakePromise.resolve = function (it) { return it; };
    // eslint-disable-next-line unicorn/no-thenable -- required for testing
    Promise.allSettled.call(FakePromise, [{ then: function (resolve, reject) { reject(); } }]);
    return result[0].status === 'rejected';
  }],
  'es.promise.any': [PROMISES_SUPPORT, SAFE_ITERATION_CLOSING_SUPPORT, PROMISE_STATICS_ITERATION, function () {
    return Promise.any;
  }],
  'es.promise.catch': PROMISES_SUPPORT,
  'es.promise.finally': [PROMISES_SUPPORT, function () {
    // eslint-disable-next-line unicorn/no-thenable -- required for testing
    return Promise.prototype['finally'].call({ then: function () { return this; } }, function () { /* empty */ });
  }],
  'es.promise.race': [PROMISES_SUPPORT, SAFE_ITERATION_CLOSING_SUPPORT, PROMISE_STATICS_ITERATION, function () {
    return Promise.race;
  }],
  'es.promise.reject': PROMISES_SUPPORT,
  'es.promise.resolve': PROMISES_SUPPORT,
  'es.promise.try': [PROMISES_SUPPORT, function () {
    var ACCEPT_ARGUMENTS = false;
    var p = Promise.resolve();
    return Promise['try'](function (argument) {
      // avoiding the use of polyfills of the previous iteration of this proposal
      // that does not accept arguments of the callback
      ACCEPT_ARGUMENTS = argument === 8;
      return p;
      // it should use `PromiseResolve`
      // https://github.com/tc39/ecma262/pull/3883
    }, 8) === p && ACCEPT_ARGUMENTS;
  }],
  'es.promise.with-resolvers': [PROMISES_SUPPORT, function () {
    return Promise.withResolvers;
  }],
  'es.array.from-async': function () {
    // V8 incorrectly closes iterators on step errors and retries failed cleanup.
    // https://issues.chromium.org/issues/511947515
    // Only a part of this can be detected synchronously, so use the V8 version where it is available.
    if (V8_VERSION || IS_CLOUDFLARE_OR_GAS) return;
    // https://bugs.webkit.org/show_bug.cgi?id=271703
    var counter = 0;
    Array.fromAsync.call(function () {
      counter++;
      return [];
    }, { length: 0 }).then(undefined, function () { /* empty */ });
    if (counter !== 1) return false;
    // Firefox and Safari do not capture `next` before calling the constructor.
    // https://bugzilla.mozilla.org/show_bug.cgi?id=2088041
    // https://bugs.webkit.org/show_bug.cgi?id=326074
    // This also avoids Firefox masking the original error when cleanup rejects.
    // https://bugzilla.mozilla.org/show_bug.cgi?id=2078778
    // V8 closes the iterator when `next` throws.
    var correct = false;
    var iterable = {};
    var iterator = {
      next: function () {
        // Incorrect third-party implementations can leave a rejection unhandled, so don't throw there.
        if (iterator.next !== iterator['return']) return { done: true };
        correct = true;
        throw iterator;
      },
      'return': function () {
        correct = false;
        return { done: true };
      }
    };
    iterable[Symbol.asyncIterator] = function () { return iterator; };
    Array.fromAsync.call(function () {
      iterator.next = iterator['return'];
      return [];
    }, iterable).then(undefined, function () { /* empty */ });
    return correct;
  },
  'es.async-disposable-stack.constructor': function () {
    // https://github.com/tc39/proposal-explicit-resource-management/issues/256
    // can't be detected synchronously
    if (V8_VERSION && V8_VERSION < 136) return;
    return typeof AsyncDisposableStack == 'function';
  },
  'es.async-iterator.async-dispose': function () {
    return AsyncIterator.prototype[Symbol.asyncDispose];
  },
  'es.reflect.apply': function () {
    try {
      return Reflect.apply(function () {
        return false;
      });
    } catch (error) {
      return Reflect.apply(function () {
        return true;
      }, null, []);
    }
  },
  'es.reflect.construct': function () {
    // https://bugzilla.mozilla.org/show_bug.cgi?id=1055472
    // https://github.com/mozilla/rhino/issues/2704
    try {
      return !Reflect.construct(function () { /* empty */ });
    } catch (error) { /* empty */ }
    function F() { /* empty */ }
    return Reflect.construct(function () { /* empty */ }, [], F) instanceof F
      // `Boolean` is checked only where `Object` fails, like in Rhino 1.9:
      // in V8, the check on `Boolean` switches its prototype to the slow dictionary mode
      && (Reflect.construct(Object, [], F) instanceof F || Reflect.construct(Boolean, [], F) instanceof F);
  },
  'es.reflect.define-property': function () {
    return !Reflect.defineProperty(Object.defineProperty({}, 1, { value: 1 }), 1, { value: 2 });
  },
  'es.reflect.delete-property': function () {
    return Reflect.deleteProperty;
  },
  'es.reflect.get': function () {
    return Reflect.get;
  },
  'es.reflect.get-own-property-descriptor': function () {
    return Reflect.getOwnPropertyDescriptor;
  },
  'es.reflect.get-prototype-of': function () {
    return Reflect.getPrototypeOf;
  },
  'es.reflect.has': function () {
    // https://github.com/mozilla/rhino/issues/2599
    return Reflect.has([1], 0);
  },
  'es.reflect.is-extensible': function () {
    return Reflect.isExtensible;
  },
  'es.reflect.own-keys': function () {
    return Reflect.ownKeys;
  },
  'es.reflect.prevent-extensions': function () {
    return Reflect.preventExtensions;
  },
  'es.reflect.set': function () {
    var object = Object.defineProperty({}, 'a', { configurable: true });
    // eslint-disable-next-line unicorn/no-unnecessary-boolean-comparison -- require exactly false
    return Reflect.set(Object.getPrototypeOf(object), 'a', 1, object) === false;
  },
  'es.reflect.set-prototype-of': function () {
    return Reflect.setPrototypeOf;
  },
  'es.reflect.to-string-tag': function () {
    return Reflect[Symbol.toStringTag];
  },
  'es.regexp.constructor': [NCG_SUPPORT, REGEXP_SOURCE_SUPPORT, function () {
    var re1 = /a/g;
    var re2 = /a/g;
    re2[Symbol.match] = false;
    // eslint-disable-next-line no-constant-binary-expression -- required for testing
    return new RegExp(re1) !== re1
      && RegExp(re1) === re1
      && RegExp(re2) !== re2
      && String(RegExp(re1, 'i')) === '/a/i'
      && new RegExp('a', 'y') // just check that it doesn't throw
      && RegExp('.', 's').exec('\n')
      && RegExp[Symbol.species];
  }],
  'es.regexp.escape': function () {
    return RegExp.escape('ab\uD840\uDC2A') === '\\x61b\uD840\uDC2A';
  },
  'es.regexp.dot-all': function () {
    var re = RegExp('.', 's');
    // Hermes 0.4 - 0.5 accepts the flag, but the dot does not match line terminators
    return re.dotAll && re.test('\n') && re.flags === 's';
  },
  'es.regexp.exec': [NCG_SUPPORT, function () {
    var re1 = /a/;
    var re2 = /b*/g;
    var reSticky = new RegExp('a', 'y');
    var reStickyAnchored = new RegExp('^a', 'y');
    var reStickyEnd = new RegExp('$', 'y');
    re1.exec('a');
    re2.exec('a');
    return re1.lastIndex === 0 && re2.lastIndex === 0
      // eslint-disable-next-line regexp/no-empty-group -- required for testing
      && /()??/.exec('')[1] === undefined
      && reSticky.exec('abc')[0] === 'a'
      && reSticky.exec('abc') === null
      && (reSticky.lastIndex = 1)
      && reSticky.exec('bac')[0] === 'a'
      && (reStickyAnchored.lastIndex = 2)
      && reStickyAnchored.exec('cba') === null
      && reStickyEnd.exec('ab') === null
      && RegExp('.', 's').exec('\n');
  }],
  'es.regexp.flags': function () {
    var INDICES_SUPPORT = true;
    try {
      RegExp('.', 'd');
    } catch (error) {
      INDICES_SUPPORT = false;
    }

    var O = {};
    // modern V8 bug
    var calls = '';
    var expected = INDICES_SUPPORT ? 'dgimsy' : 'gimsy';

    function addGetter(key, chr) {
      Object.defineProperty(O, key, { get: function () {
        calls += chr;
        return true;
      } });
    }

    var pairs = {
      dotAll: 's',
      global: 'g',
      ignoreCase: 'i',
      multiline: 'm',
      sticky: 'y'
    };

    if (INDICES_SUPPORT) pairs.hasIndices = 'd';

    for (var key in pairs) addGetter(key, pairs[key]);

    var result = Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags').get.call(O);

    return result === expected && calls === expected;
  },
  'es.regexp.sticky': function () {
    // eslint-disable-next-line unicorn/no-unnecessary-boolean-comparison -- require exactly true
    return new RegExp('a', 'y').sticky === true;
  },
  'es.regexp.test': function () {
    var execCalled = false;
    var re = /[ac]/;
    re.exec = function () {
      execCalled = true;
      return /./.exec.apply(this, arguments);
    };
    var dotAll = RegExp('.', 's');
    return re.test('abc') === true && execCalled && dotAll.dotAll && dotAll.test('\n') && dotAll.flags === 's';
  },
  'es.regexp.to-string': function () {
    var re = /a/;
    var source = Object.getOwnPropertyDescriptor(re, 'source');
    if (RegExp.prototype.toString.call({ source: 'a', flags: 'b' }) !== '/a/b'
      || RegExp.prototype.toString.name !== 'toString') return false;
    if (source && !source.configurable) return NCG_SUPPORT() && REGEXP_SOURCE_SUPPORT();
    Object.defineProperty(re, 'source', { value: 'b' });
    Object.defineProperty(re, 'flags', { value: 'i' });
    return RegExp.prototype.toString.call(re) === '/b/i';
  },
  'es.set.constructor': [SAFE_ITERATION_CLOSING_SUPPORT, createIteratorStepErrorsTest(function (iterable) {
    new Set(iterable);
  }), createNextReadOnceTest(function (iterable) {
    new Set(iterable);
  }), function () {
    var called = 0;
    var iterable = {
      next: function () {
        return { done: !!called++, value: 1 };
      }
    };
    iterable[Symbol.iterator] = function () {
      return this;
    };

    var set = new Set(iterable);
    var iterator = set[Symbol.iterator]();
    // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
    var nan = parseFloat('x');
    // a zero created at runtime: `0 / 0` is a negative NaN on x86
    var zero = new Set().size;
    // V8 ~ Chrome 42- fails on -0 and Chrome 41- on NaN from arithmetic, only with 5+ elements
    var filled = new Set();
    for (var i = 0; i < 5; i++) filled.add(i);
    filled.add(nan);
    return set.forEach
      && iterator.next()
      && set.has(1)
      && set.add(-0) === set
      && set.has(0)
      // Hermes < 0.13 bug: https://github.com/meta/hermes/pull/1329
      // Safari < 13 bug: https://bugs.webkit.org/show_bug.cgi?id=197362
      && set.add(nan) === set
      && set.has(-nan)
      // Hermes 0.13 and React Native < 0.79 on x86 bug: https://github.com/facebook/hermes/commit/c908a05d2823b757c53a6f758683e0756a9883c5
      && set.has(zero / zero)
      // Hermes 250829098.0.0+ bug: https://github.com/meta/hermes/issues/2429
      && 1 / new Set([-0]).values().next().value > 0
      && filled.has(-0)
      && filled.has(zero / zero)
      && set[Symbol.toStringTag]
      && hasCorrectIteratorPrototype(iterator, 'Set Iterator')
      && Set[Symbol.species] === Set;
  }],
  'es.set.difference.v2': [createSetMethodTest('difference', function (result) {
    return result.size === 0;
  }), function () {
    // A WebKit bug occurs when `this` is updated while Set.prototype.difference is being executed
    // https://bugs.webkit.org/show_bug.cgi?id=288595
    var setLike = {
      size: 1,
      has: function () { return true; },
      keys: function () {
        var index = 0;
        return {
          next: function () {
            var done = index++ > 1;
            if (baseSet.has(1)) baseSet.clear();
            return { done: done, value: 2 };
          }
        };
      }
    };

    var baseSet = new Set([1, 2, 3, 4]);

    return baseSet.difference(setLike).size === 3;
  }, function () {
    // V8 < 13.1 and some polyfills iterate the receiver instead of its copy in the `has` branch
    // https://issues.chromium.org/issues/364871808
    var baseSet = new Set([1, 2, 3]);
    var calls = 0;
    return baseSet.difference({
      size: 10,
      has: function () {
        calls++;
        baseSet.clear();
        return false;
      },
      keys: function () { /* empty */ }
    }).size === 3 && calls === 3;
  }],
  'es.set.intersection.v2': [createSetMethodTest('intersection', function (result) {
    return result.size === 2 && result.has(1) && result.has(2);
  }), function () {
    return String(Array.from(new Set([1, 2, 3]).intersection(new Set([3, 2])))) === '3,2';
  }],
  'es.set.is-disjoint-from.v2': createSetMethodTest('isDisjointFrom', function (result) {
    return !result;
  }),
  'es.set.is-subset-of.v2': createSetMethodTest('isSubsetOf', function (result) {
    return result;
  }),
  'es.set.is-superset-of.v2': createSetMethodTest('isSupersetOf', function (result) {
    return !result;
  }),
  'es.set.symmetric-difference.v2': [
    createSetMethodTest('symmetricDifference'),
    createSetMethodTestShouldGetKeysBeforeCloning('symmetricDifference')
  ],
  'es.set.union.v2': [
    createSetMethodTest('union'),
    createSetMethodTestShouldGetKeysBeforeCloning('union')
  ],
  'es.string.at-alternative': function () {
    return '\uD842\uDFB7'.at(-2) === '\uD842';
  },
  'es.string.code-point-at': function () {
    return String.prototype.codePointAt;
  },
  'es.string.ends-with': createIsRegExpLogicTest('endsWith'),
  'es.string.from-code-point': function () {
    var counter = 0;
    String.fromCodePoint({ valueOf: function () { return counter++; } });
    return counter === 1 && String.fromCodePoint.length === 1;
  },
  'es.string.includes': createIsRegExpLogicTest('includes'),
  'es.string.is-well-formed': function () {
    return String.prototype.isWellFormed;
  },
  'es.string.iterator': [SYMBOLS_SUPPORT, function () {
    return hasCorrectIteratorPrototype(''[Symbol.iterator](), 'String Iterator');
  }],
  'es.string.match': function () {
    var O = {};
    O[Symbol.match] = function () { return 7; };

    var execCalled = false;
    var re = /a/;
    re.exec = function () {
      execCalled = true;
      return null;
    };
    re[Symbol.match]('');

    // ChakraCore can split surrogate pairs after empty Unicode matches.
    var unicodeRe;
    try {
      // eslint-disable-next-line regexp/no-empty-group -- required for testing
      unicodeRe = RegExp('(?:)', 'gu');
    } catch (error) { /* no native u flag */ }

    // eslint-disable-next-line regexp/prefer-regexp-exec -- required for testing
    return ''.match(O) === 7
      && execCalled
      // eslint-disable-next-line regexp/prefer-regexp-exec -- required for testing
      && (!unicodeRe || '\uD83D\uDE00'.match(unicodeRe).length === 2)
      && (hasCorrectUnicodeSetsAdvance() || hasCorrectUnicodeSetsMatch())
      && hasNullMethodFallback('match', Symbol.match)
      && hasCorrectSymbolFallback('match', Symbol.match);
  },
  'es.string.match-all': function () {
    try {
      // eslint-disable-next-line regexp/no-missing-g-flag -- required for testing
      'a'.matchAll(/./);
    } catch (error1) {
      // Rhino 1.8.0-1.8.1 ignores `Symbol.match` on ordinary objects.
      var regExpLike = { flags: 'i' };
      regExpLike[Symbol.match] = true;
      try {
        'a'.matchAll(regExpLike);
        return false;
      } catch (error2) { /* empty */ }
      // Rhino 1.8.0-1.9.3 has no shared iterator prototype.
      if (!hasCorrectIteratorPrototype('a'.matchAll(/./g), 'RegExp String Iterator')) return false;
      var re = /a/g;
      var called = false;
      re.constructor = {};
      re.constructor[Symbol.species] = function () {
        called = true;
        return re;
      };
      'a'.matchAll(re);
      if (!called) return false;
      // https://bugs.webkit.org/show_bug.cgi?id=272274
      // https://bugzilla.mozilla.org/show_bug.cgi?id=1899413
      try {
        // eslint-disable-next-line regexp/no-empty-group -- required for testing
        re = RegExp('(?:)', 'gv');
      } catch (error3) { return true; }
      var iterator = '\uD83D\uDE00'.matchAll(re);
      if (iterator.next().done || iterator.next().value.index !== 2) return false;
      // Firefox 132-147 ignores `v` on the slow path. https://bugzilla.mozilla.org/show_bug.cgi?id=2008866
      re.exec = null;
      iterator = '\uD83D\uDE00'.matchAll(re);
      return !iterator.next().done && iterator.next().value.index === 2;
    }
  },
  'es.string.pad-end': function () {
    return String.prototype.padEnd && !WEBKIT_STRING_PAD_BUG && !V8_STRING_PAD_BUG;
  },
  'es.string.pad-start': function () {
    return String.prototype.padStart && !WEBKIT_STRING_PAD_BUG && !V8_STRING_PAD_BUG;
  },
  'es.string.raw': function () {
    return String.raw;
  },
  'es.string.repeat': function () {
    return String.prototype.repeat && !(V8_VERSION && V8_VERSION < 49);
  },
  'es.string.replace': function () {
    var O = {};
    O[Symbol.replace] = function () { return 7; };

    var execCalled = false;
    var re = /a/;
    re.exec = function () {
      execCalled = true;
      return null;
    };
    re[Symbol.replace]('');

    var re2 = /./;
    re2.exec = function () {
      var result = [];
      result.groups = { a: '7' };
      return result;
    };

    // ChakraCore and JSC before Safari 16.5 / Bun 0.7.1 can split surrogate pairs after empty Unicode matches.
    var unicodeRe, stickyRe, globalStickyRe;
    try {
      // eslint-disable-next-line regexp/no-empty-group -- required for testing
      unicodeRe = RegExp('(?:)', 'gu');
    } catch (error) { /* no native u flag */ }
    try {
      stickyRe = RegExp('a', 'y');
      stickyRe.lastIndex = 1;
      // eslint-disable-next-line sonarjs/stateful-regex -- required for testing
      globalStickyRe = RegExp('a', 'gy');
      globalStickyRe.lastIndex = 1;
    } catch (error) { /* no native y flag */ }

    return ''.replace(O) === 7
      && execCalled
      // eslint-disable-next-line regexp/no-useless-dollar-replacements -- false positive
      && ''.replace(re2, '$<a>') === '7'
      // eslint-disable-next-line regexp/prefer-escape-replacement-dollar-char -- required for testing
      && 'a'.replace(/./, '$0') === '$0'
      && /./[Symbol.replace]('a', '$0') === '$0'
      // https://github.com/WebKit/WebKit/pull/14123
      && (!unicodeRe || (
        '\uD83D\uDE00'.replace(unicodeRe, '-') === '-\uD83D\uDE00-'
        // https://bugs.webkit.org/show_bug.cgi?id=267011
        // eslint-disable-next-line unicorn/prefer-string-replace-all -- testing replace
        && '\uD83D\uDE00'.replace(RegExp('^|.', 'gu'), '') === '\uD83D\uDE00'
      ))
      // Safari and Bun < 1.4.0 ignore lastIndex on non-global sticky replacements.
      // https://bugs.webkit.org/show_bug.cgi?id=297193
      && (!stickyRe || 'aa'.replace(stickyRe, 'b') === 'ab' && stickyRe.lastIndex === 2)
      // Rhino 1.9.1-1.9.3 starts global sticky replacements at lastIndex.
      && (!globalStickyRe || globalStickyRe[Symbol.replace]('aa', 'b') === 'bb' && globalStickyRe.lastIndex === 0)
      && hasCorrectUnicodeSetsAdvance()
      && hasNullMethodFallback('replace', Symbol.replace);
  },
  'es.string.replace-all': function () {
    // Safari 13.1 calls a null `@@replace`. Rhino 1.7.15-1.8.1 ignores it.
    // es-shims string.prototype.replaceall 1.0.6 checks the global flag even when `@@match` is false.
    // Some polyfills delegate to `String#replace`, replacing only the first literal match.
    var re = /a/;
    re[Symbol.match] = false;
    re[Symbol.replace] = null;
    // eslint-disable-next-line regexp/no-missing-g-flag -- `@@match` is false
    if ('a/a//a/'.replaceAll(re, '') !== 'a') return false;
    // JSC before Safari 16.5 / Bun 0.7.1 splits surrogate pairs after empty Unicode matches.
    // https://github.com/WebKit/WebKit/pull/14123
    var unicodeRe;
    try {
      // eslint-disable-next-line regexp/no-empty-group -- required for testing
      unicodeRe = RegExp('(?:)', 'gu');
    } catch (error) { return true; }
    return '\uD83D\uDE00'.replaceAll(unicodeRe, '-') === '-\uD83D\uDE00-'
      // https://bugs.webkit.org/show_bug.cgi?id=267011
      && '\uD83D\uDE00'.replaceAll(RegExp('^|.', 'gu'), '') === '\uD83D\uDE00'
      && hasCorrectUnicodeSetsAdvance();
  },
  'es.string.search': function () {
    var O = {};
    O[Symbol.search] = function () { return 7; };

    var re = /a/;
    var seen;
    re.lastIndex = -0;
    re.exec = function () {
      seen = this.lastIndex;
      return null;
    };
    // A miss in native @@search crashes Rhino 1.7.13, even inside try/catch.
    // https://github.com/mozilla/rhino/pull/927
    re[Symbol.search]('a');
    if (1 / seen !== Infinity || 1 / re.lastIndex !== -Infinity) return false;
    re.lastIndex = 0;
    Object.defineProperty(re, 'lastIndex', { writable: false });
    re[Symbol.search]('a');
    // https://bugs.webkit.org/show_bug.cgi?id=288832
    var frozen = /a/;
    frozen.lastIndex = -0;
    Object.defineProperty(frozen, 'lastIndex', { writable: false });
    try {
      frozen[Symbol.search]('a');
      return false;
    } catch (error) { /* empty */ }

    return ''.search(O) === 7
      && hasNullMethodFallback('search', Symbol.search)
      && hasCorrectSymbolFallback('search', Symbol.search);
  },
  'es.string.split': function () {
    var O = {};
    O[Symbol.split] = function () { return 7; };

    // JavaScriptCore can read or convert the match length twice.
    // https://bugs.webkit.org/show_bug.cgi?id=305277
    var lengthReads = 0;
    var re = /a/;
    re.exec = function () {
      re.lastIndex = 1;
      return { length: { valueOf: function () { return ++lengthReads === 1 ? 2 : 1; } } };
    };
    re.constructor = {};
    re.constructor[Symbol.species] = function () { return re; };
    re[Symbol.split]('a');

    // eslint-disable-next-line regexp/no-empty-group -- required for testing
    var re2 = /(?:)/;
    var originalExec = re2.exec;
    re2.exec = function () { return originalExec.apply(this, arguments); };
    var result = 'ab'.split(re2);

    // ChakraCore can split surrogate pairs after empty Unicode matches.
    var unicodeRe;
    try {
      // eslint-disable-next-line regexp/no-empty-group -- required for testing
      unicodeRe = RegExp('(?:)', 'u');
    } catch (error) { /* no native u flag */ }

    var sticky = RegExp('a|bc', 'y');
    return ''.split(O) === 7
      && lengthReads === 1
      && result.length === 2
      && result[0] === 'a'
      && result[1] === 'b'
      && (!unicodeRe || '\uD83D\uDE00'.split(unicodeRe).length === 1)
      && hasCorrectUnicodeSetsAdvance()
      // A patched exec makes native @@split repeat a forward search at each position in Safari 10-11.0.
      && (sticky.exec('xa') === null || NCG_SUPPORT())
      && hasNullMethodFallback('split', Symbol.split);
  },
  'es.string.starts-with': createIsRegExpLogicTest('startsWith'),
  'es.string.substr': function () {
    return 'ab'.substr(-1) === 'b';
  },
  'es.string.to-well-formed': function () {
    // Safari ToString conversion bug
    // https://bugs.webkit.org/show_bug.cgi?id=251757
    return String.prototype.toWellFormed.call(1) === '1';
  },
  'es.string.trim': createStringTrimMethodTest('trim'),
  'es.string.trim-end': [createStringTrimMethodTest('trimEnd'), function () {
    return String.prototype.trimRight === String.prototype.trimEnd;
  }],
  'es.string.trim-left': [createStringTrimMethodTest('trimStart'), function () {
    return String.prototype.trimLeft === String.prototype.trimStart;
  }],
  'es.string.trim-right': [createStringTrimMethodTest('trimEnd'), function () {
    return String.prototype.trimRight === String.prototype.trimEnd;
  }],
  'es.string.trim-start': [createStringTrimMethodTest('trimStart'), function () {
    return String.prototype.trimLeft === String.prototype.trimStart;
  }],
  'es.string.anchor': createStringHTMLMethodTest('anchor'),
  'es.string.big': createStringHTMLMethodTest('big'),
  'es.string.blink': createStringHTMLMethodTest('blink'),
  'es.string.bold': createStringHTMLMethodTest('bold'),
  'es.string.fixed': createStringHTMLMethodTest('fixed'),
  'es.string.fontcolor': createStringHTMLMethodTest('fontcolor'),
  'es.string.fontsize': createStringHTMLMethodTest('fontsize'),
  'es.string.italics': createStringHTMLMethodTest('italics'),
  'es.string.link': createStringHTMLMethodTest('link'),
  'es.string.small': createStringHTMLMethodTest('small'),
  'es.string.strike': createStringHTMLMethodTest('strike'),
  'es.string.sub': createStringHTMLMethodTest('sub'),
  'es.string.sup': createStringHTMLMethodTest('sup'),
  'es.typed-array.float32-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.float64-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.int8-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.int16-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.int32-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.uint8-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.uint8-clamped-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.uint16-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.uint32-array': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    TYPED_ARRAY_SPECIES_AND_TAG_SUPPORT
  ],
  'es.typed-array.at': function () {
    return Int8Array.prototype.at;
  },
  'es.typed-array.copy-within': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.copyWithin;
  }],
  'es.typed-array.every': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.every;
  }],
  'es.typed-array.fill': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    var count = 0;
    new Int8Array(2).fill({ valueOf: function () { return count++; } });
    return count === 1;
  }],
  'es.typed-array.filter': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.filter;
  }],
  'es.typed-array.find': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.find;
  }],
  'es.typed-array.find-index': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.findIndex;
  }],
  'es.typed-array.find-last': function () {
    return Int8Array.prototype.findLast;
  },
  'es.typed-array.find-last-index': function () {
    return Int8Array.prototype.findLastIndex;
  },
  'es.typed-array.for-each': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.forEach;
  }],
  'es.typed-array.from': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    ITERATOR_RESULT_CHECK_SUPPORT,
    function () {
      return Int8Array.from;
    },
    createNextReadOnceTest(function (iterable) {
      Int8Array.from(iterable);
    })
  ],
  'es.typed-array.includes': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    var thrower = { valueOf: function () { throw 1; } };
    /* eslint-disable unicorn/no-unnecessary-boolean-comparison -- require exactly false */
    if (!Int8Array.prototype.includes
      || new Int8Array(0).includes(0, thrower) !== false
      || new Int8Array(0).includes() !== false
      || new Int8Array(1).includes() !== false) return false;
    /* eslint-enable unicorn/no-unnecessary-boolean-comparison -- end of return value checks */
    try {
      new Int8Array(1).includes('x', thrower);
    } catch (error) {
      return error === 1;
    }
    return false;
  }],
  'es.typed-array.index-of': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    var thrower = { valueOf: function () { throw 1; } };
    if (1 / new Int8Array(1).indexOf(0, -0) !== Infinity
      || new Int8Array(0).indexOf(0, thrower) !== -1
      || new Int8Array(0).indexOf() !== -1
      || new Int8Array(1).indexOf() !== -1) return false;
    try {
      new Int8Array(1).indexOf('x', thrower);
    } catch (error) {
      return error === 1;
    }
    return false;
  }],
  'es.typed-array.iterator': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    try {
      Int8Array.prototype[Symbol.iterator].call([1]);
    } catch (error) {
      return Int8Array.prototype[Symbol.iterator].name === 'values'
        && Int8Array.prototype[Symbol.iterator] === Int8Array.prototype.values
        && Int8Array.prototype.keys
        && Int8Array.prototype.entries;
    }
  }],
  'es.typed-array.join': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.join;
  }],
  'es.typed-array.last-index-of': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    var thrower = { valueOf: function () { throw 1; } };
    if (1 / new Int8Array(1).lastIndexOf(0, -0) !== Infinity
      || new Int8Array(0).lastIndexOf(0, thrower) !== -1
      || new Int8Array(0).lastIndexOf() !== -1
      || new Int8Array(1).lastIndexOf() !== -1
      || new Int8Array(2).lastIndexOf(0, undefined) !== 0) return false;
    try {
      new Int8Array(1).lastIndexOf('x', thrower);
    } catch (error) {
      return error === 1;
    }
    return false;
  }],
  'es.typed-array.map': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.map;
  }],
  'es.typed-array.of': [
    ARRAY_BUFFER_VIEWS_SUPPORT,
    TYPED_ARRAY_CONSTRUCTORS_NOT_REQUIRES_WRAPPERS,
    function () {
      return Int8Array.of;
    }
  ],
  'es.typed-array.reduce': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.reduce;
  }],
  'es.typed-array.reduce-right': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.reduceRight;
  }],
  'es.typed-array.reverse': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.reverse;
  }],
  'es.typed-array.set': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    function corruptsOverlap(target, source) {
      source[2] = 1;
      target.set(source, 1);
      return target[3] !== 1;
    }
    // NodeJS 0.11.4 and 0.11.5 throw on a number and hang on the overlap test.
    var array = new Uint8ClampedArray(3);
    array.set(1);
    array.set('2', 1);
    Int8Array.prototype.set.call(array, { length: 1, 0: 3 }, 2);
    if (array[0] !== 0 || array[1] !== 2 || array[2] !== 3) return false;
    // Rhino 1.9.0-1.9.3 loses the NaN payload on same-type copies.
    var buffer = new ArrayBuffer(8);
    var bits = new Uint32Array(buffer);
    bits[0] = 0x7FDF0033;
    new Float32Array(buffer).set(new Float32Array(buffer, 0, 1), 1);
    if (bits[1] !== 0x7FDF0033) return false;
    buffer = new ArrayBuffer(4);
    if (corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3))) return false;
    // V8 < 6.2 reads properties of views of different types instead of their internal slots
    var reads = 0;
    var view = Object.defineProperty(new Uint8Array(buffer, 0, 1), 'BYTES_PER_ELEMENT', { get: function () {
      return ++reads;
    } });
    new Int8Array(buffer).set(view, 1);
    if (reads) return false;
    var memory, other;
    if (GLOBAL.SharedArrayBuffer) {
      buffer = new GLOBAL.SharedArrayBuffer(8);
      if (corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3))) return false;
      if (GLOBAL.SharedArrayBuffer.prototype.grow) {
        var growable = new GLOBAL.SharedArrayBuffer(4, { maxByteLength: 8 });
        if (corruptsOverlap(new Int8Array(growable), new Int8Array(growable, 0, 3))) return false;
      }
      if (GLOBAL.structuredClone) {
        other = GLOBAL.structuredClone(buffer);
        if (corruptsOverlap(new Uint16Array(buffer), new Uint8Array(other, 0, 3))) return false;
      }
    }
    if (GLOBAL.WebAssembly && GLOBAL.WebAssembly.Memory) try {
      memory = new GLOBAL.WebAssembly.Memory({ initial: 1, maximum: 2, shared: true });
    } catch (error) { /* empty */ }
    if (memory && !(memory.buffer instanceof ArrayBuffer)) {
      buffer = memory.buffer;
      if (corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3))) return false;
      memory.grow(1);
      if (corruptsOverlap(new Uint16Array(buffer), new Uint8Array(memory.buffer, 0, 3))) return false;
    }
    return true;
  }],
  'es.typed-array.slice': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    var array = new Int8Array(1);
    // Rhino 1.8 returns a view on the source buffer
    // https://github.com/mozilla/rhino/pull/1905
    return array.slice().buffer !== array.buffer;
  }],
  'es.typed-array.some': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.some;
  }],
  'es.typed-array.sort': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    try {
      new Uint16Array(1).sort(null);
      new Uint16Array(1).sort({});
      return false;
    } catch (error) { /* empty */ }
    // stable sort
    var array = new Uint16Array(516);
    var expected = Array(516);
    var index, mod;

    for (index = 0; index < 516; index++) {
      mod = index % 4;
      array[index] = 515 - index;
      expected[index] = index - 2 * mod + 3;
    }

    array.sort(function (a, b) {
      return (a / 4 | 0) - (b / 4 | 0);
    });

    for (index = 0; index < 516; index++) {
      if (array[index] !== expected[index]) return;
    }
    // V8 12.4 - 13.4 with `Float16Array` enabled sorts its values by bits without a comparator
    return typeof Float16Array != 'function' || new Float16Array([1, -1]).sort()[0] === -1;
  }],
  'es.typed-array.subarray': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.subarray;
  }],
  'es.typed-array.to-locale-string': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    try {
      Int8Array.prototype.toLocaleString.call([1, 2]);
    } catch (error) {
      return [1, 2].toLocaleString() === new Int8Array([1, 2]).toLocaleString();
    }
  }],
  'es.typed-array.to-string': [ARRAY_BUFFER_VIEWS_SUPPORT, function () {
    return Int8Array.prototype.toString === Array.prototype.toString;
  }],
  'es.typed-array.to-reversed': function () {
    return Int8Array.prototype.toReversed;
  },
  'es.typed-array.to-sorted': function () {
    return Int8Array.prototype.toSorted
      // V8 12.4 - 13.4 with `Float16Array` enabled sorts its values by bits without a comparator
      && (typeof Float16Array != 'function' || new Float16Array([1, -1]).toSorted()[0] === -1);
  },
  'es.typed-array.with': [function () {
    try {
      new Int8Array(1)['with'](2, { valueOf: function () { throw 8; } });
    } catch (error) {
      return error === 8;
    }
  }, function () {
    // WebKit doesn't handle this correctly. It should truncate a negative fractional index to zero, but instead throws an error
    // Copyright (C) 2025 André Bargull. All rights reserved.
    // This code is governed by the BSD license found in the LICENSE file.
    // https://github.com/tc39/test262/pull/4477/commits/bd47071722d914036280cdd795a6ac6046d1c6f9
    var ta = new Int8Array(1);
    var result = ta['with'](-0.5, 1);
    return result[0] === 1;
  }, function () {
    // Rhino 1.9 converts the value with ToNumber instead of ToBigInt on BigInt arrays
    // https://github.com/mozilla/rhino/pull/2467
    // eslint-disable-next-line unicorn/prefer-bigint-literals -- ES5 syntax
    return typeof BigInt64Array != 'function' || new BigInt64Array(1)['with'](0, BigInt(1))[0] === BigInt(1);
  }],
  'es.uint8-array.from-base64': function () {
    try {
      Uint8Array.fromBase64('a');
      return;
    } catch (error) { /* empty */ }
    if (!Uint8Array.fromBase64) return false;
    try {
      Uint8Array.fromBase64('', null);
    } catch (error) {
      return true;
    }
  },
  'es.uint8-array.from-hex': function () {
    return Uint8Array.fromHex;
  },
  'es.uint8-array.set-from-base64': function () {
    // https://issues.chromium.org/issues/454630441
    // https://github.com/simdutf/simdutf/pull/825
    try {
      var rab = new ArrayBuffer(4, { maxByteLength: 8 });
      var view = new Uint8Array(rab);
      var result = view.setFromBase64('Zm9v\n');
      if (result.read !== 5 || result.written !== 3) return false;
      // V8 and JavaScriptCore read past the last chunk that fits.
      // https://github.com/tc39/test262/pull/4605
      // https://groups.google.com/g/v8-dev/c/sMEwyJ9GtY0
      // https://github.com/WebKit/WebKit/blob/52cfc989e4a5cf1cc63da6d72b65d16946f821f5/JSTests/test262/expectations.yaml#L55-L57
      var full = new Uint8Array(3);
      if (full.setFromBase64('Zm9v\n').read !== 4 || full.setFromBase64('Zm9v#').read !== 4) return false;
      if (view.setFromBase64('Zm9vAAA', { lastChunkHandling: 'strict' }).read !== 4) return false;
    } catch (error) {
      return false;
    }
    var target = new Uint8Array([255, 255, 255, 255, 255]);
    try {
      target.setFromBase64('', null);
      return false;
    } catch (error) { /* empty */ }
    try {
      target.setFromBase64('a');
      return;
    } catch (error) { /* empty */ }
    try {
      target.setFromBase64('MjYyZg===');
    } catch (error) {
      return target[0] === 50 && target[1] === 54 && target[2] === 50 && target[3] === 255 && target[4] === 255;
    }
  },
  'es.uint8-array.set-from-hex': function () {
    // Should not throw an error on length-tracking views over ResizableArrayBuffer
    // https://issues.chromium.org/issues/454630441
    try {
      var rab = new ArrayBuffer(16, { maxByteLength: 1024 });
      new Uint8Array(rab).setFromHex('cafed00d');
      return true;
    } catch (error) { /* empty */ }
  },
  'es.uint8-array.to-base64': function () {
    if (!Uint8Array.prototype.toBase64) return false;
    // https://issues.chromium.org/issues/454630441
    try {
      var rab = new ArrayBuffer(1, { maxByteLength: 2 });
      if (new Uint8Array(rab).toBase64() !== 'AA==') return false;
    } catch (error) {
      return false;
    }
    try {
      var target = new Uint8Array();
      target.toBase64(null);
    } catch (error) {
      return true;
    }
  },
  'es.uint8-array.to-hex': function () {
    if (!Uint8Array.prototype.toHex) return false;
    try {
      // https://issues.chromium.org/issues/454630441
      var rab = new ArrayBuffer(1, { maxByteLength: 2 });
      var target = new Uint8Array([255, 255, 255, 255, 255, 255, 255, 255]);
      return target.toHex() === 'ffffffffffffffff' && new Uint8Array(rab).toHex() === '00';
    } catch (error) {
      return false;
    }
  },
  'es.unescape': function () {
    return unescape;
  },
  'es.weak-map.constructor': [SAFE_ITERATION_CLOSING_SUPPORT, createIteratorStepErrorsTest(function (iterable) {
    new WeakMap(iterable);
  }), createNextReadOnceTest(function (iterable) {
    new WeakMap(iterable);
  }), function () {
    var key = Object.freeze([]);
    var called = 0;
    var iterable = {
      next: function () {
        return { done: !!called++, value: [key, 1] };
      }
    };
    iterable[Symbol.iterator] = function () {
      return this;
    };

    var map = new WeakMap(iterable);
    // MS IE bug
    return map.get(key) === 1
      && map.get(null) === undefined
      && map.set({}, 2) === map
      && map[Symbol.toStringTag]
      // MS Edge bug
      && Object.isFrozen(key);
  }],
  'es.weak-map.get-or-insert': function () {
    return WeakMap.prototype.getOrInsert;
  },
  'es.weak-map.get-or-insert-computed': function () {
    if (!WeakMap.prototype.getOrInsertComputed) return;
    try {
      new WeakMap().getOrInsertComputed(1, function () { throw 1; });
    } catch (error) {
      // FF144 Nightly - Beta 3 bug
      // https://bugzilla.mozilla.org/show_bug.cgi?id=1988369
      return error instanceof TypeError;
    }
  },
  'es.weak-set.constructor': [SAFE_ITERATION_CLOSING_SUPPORT, createIteratorStepErrorsTest(function (iterable) {
    new WeakSet(iterable);
  }), createNextReadOnceTest(function (iterable) {
    new WeakSet(iterable);
  }), function () {
    var key = {};
    var called = 0;
    var iterable = {
      next: function () {
        return { done: !!called++, value: key };
      }
    };
    iterable[Symbol.iterator] = function () {
      return this;
    };

    var set = new WeakSet(iterable);
    return set.has(key)
      && !set.has(null)
      && set.add({}) === set
      && set[Symbol.toStringTag];
  }],
  'esnext.array.filter-reject': function () {
    return [].filterReject;
  },
  'esnext.array.is-template-object': function () {
    return Array.isTemplateObject;
  },
  'esnext.array.unique-by': function () {
    return [].uniqueBy;
  },
  'esnext.async-iterator.constructor': function () {
    return typeof AsyncIterator == 'function';
  },
  'esnext.async-iterator.drop': function () {
    return AsyncIterator.prototype.drop;
  },
  'esnext.async-iterator.every': function () {
    return AsyncIterator.prototype.every;
  },
  'esnext.async-iterator.filter': function () {
    return AsyncIterator.prototype.filter;
  },
  'esnext.async-iterator.find': function () {
    return AsyncIterator.prototype.find;
  },
  'esnext.async-iterator.flat-map': function () {
    return AsyncIterator.prototype.flatMap;
  },
  'esnext.async-iterator.for-each': function () {
    return AsyncIterator.prototype.forEach;
  },
  'esnext.async-iterator.from': function () {
    return AsyncIterator.from;
  },
  'esnext.async-iterator.map': function () {
    return AsyncIterator.prototype.map;
  },
  'esnext.async-iterator.reduce': function () {
    return AsyncIterator.prototype.reduce;
  },
  'esnext.async-iterator.some': function () {
    return AsyncIterator.prototype.some;
  },
  'esnext.async-iterator.take': function () {
    return AsyncIterator.prototype.take;
  },
  'esnext.async-iterator.to-array': function () {
    return AsyncIterator.prototype.toArray;
  },
  'esnext.composite-key': function () {
    return compositeKey;
  },
  'esnext.composite-symbol': function () {
    return compositeSymbol;
  },
  'esnext.data-view.get-uint8-clamped': [ARRAY_BUFFER_SUPPORT, function () {
    return DataView.prototype.getUint8Clamped;
  }],
  'esnext.data-view.set-uint8-clamped': [ARRAY_BUFFER_SUPPORT, function () {
    return DataView.prototype.setUint8Clamped;
  }],
  'esnext.function.demethodize': function () {
    return Function.prototype.demethodize;
  },
  'esnext.function.is-callable': function () {
    return Function.isCallable;
  },
  'esnext.function.is-constructor': function () {
    return Function.isConstructor;
  },
  'esnext.function.metadata': function () {
    return Function.prototype[Symbol.metadata] === null;
  },
  'esnext.iterator.range': function () {
    return Iterator.range;
  },
  'esnext.iterator.to-async': function () {
    return Iterator.prototype.toAsync;
  },
  'esnext.map.delete-all': function () {
    return Map.prototype.deleteAll;
  },
  'esnext.map.every': function () {
    return Map.prototype.every;
  },
  'esnext.map.filter': function () {
    return Map.prototype.filter;
  },
  'esnext.map.find': function () {
    return Map.prototype.find;
  },
  'esnext.map.find-key': function () {
    return Map.prototype.findKey;
  },
  'esnext.map.from': function () {
    return Map.from;
  },
  'esnext.map.includes': function () {
    return Map.prototype.includes;
  },
  'esnext.map.key-by': function () {
    return Map.keyBy;
  },
  'esnext.map.key-of': function () {
    return Map.prototype.keyOf;
  },
  'esnext.map.map-keys': function () {
    return Map.prototype.mapKeys;
  },
  'esnext.map.map-values': function () {
    return Map.prototype.mapValues;
  },
  'esnext.map.merge': function () {
    return Map.prototype.merge;
  },
  'esnext.map.of': function () {
    return Map.of;
  },
  'esnext.map.reduce': function () {
    return Map.prototype.reduce;
  },
  'esnext.map.some': function () {
    return Map.prototype.some;
  },
  'esnext.map.update': function () {
    return Map.prototype.update;
  },
  'esnext.math.deg-per-rad': function () {
    return Math.DEG_PER_RAD;
  },
  'esnext.math.degrees': function () {
    return Math.degrees;
  },
  'esnext.math.fscale': function () {
    return Math.fscale;
  },
  'esnext.math.rad-per-deg': function () {
    return Math.RAD_PER_DEG;
  },
  'esnext.math.radians': function () {
    return Math.radians;
  },
  'esnext.math.scale': function () {
    return Math.scale;
  },
  'esnext.math.signbit': function () {
    return Math.signbit;
  },
  'esnext.number.clamp': function () {
    return Number.prototype.clamp;
  },
  'esnext.number.from-string': function () {
    return Number.fromString;
  },
  'esnext.set.add-all': function () {
    return Set.prototype.addAll;
  },
  'esnext.promise.all-keyed': function () {
    return Promise.allKeyed;
  },
  'esnext.promise.all-settled-keyed': function () {
    return Promise.allSettledKeyed;
  },
  'esnext.set.delete-all': function () {
    return Set.prototype.deleteAll;
  },
  'esnext.set.every': function () {
    return Set.prototype.every;
  },
  'esnext.set.filter': function () {
    return Set.prototype.filter;
  },
  'esnext.set.find': function () {
    return Set.prototype.find;
  },
  'esnext.set.from': function () {
    return Set.from;
  },
  'esnext.set.join': function () {
    return Set.prototype.join;
  },
  'esnext.set.map': function () {
    return Set.prototype.map;
  },
  'esnext.set.of': function () {
    return Set.of;
  },
  'esnext.set.reduce': function () {
    return Set.prototype.reduce;
  },
  'esnext.set.some': function () {
    return Set.prototype.some;
  },
  'esnext.string.code-points': function () {
    return String.prototype.codePoints;
  },
  'esnext.string.cooked': function () {
    return String.cooked;
  },
  'esnext.string.dedent': function () {
    return String.dedent;
  },
  'esnext.symbol.custom-matcher': function () {
    return Symbol.customMatcher;
  },
  'esnext.symbol.is-registered-symbol': function () {
    return Symbol.isRegisteredSymbol;
  },
  'esnext.symbol.is-well-known-symbol': function () {
    return Symbol.isWellKnownSymbol;
  },
  'esnext.symbol.metadata': function () {
    return Symbol.metadata;
  },
  'esnext.symbol.observable': function () {
    return Symbol.observable;
  },
  'esnext.typed-array.filter-reject': function () {
    return Int8Array.prototype.filterReject;
  },
  'esnext.typed-array.unique-by': function () {
    return Int8Array.prototype.uniqueBy;
  },
  'esnext.weak-map.delete-all': function () {
    return WeakMap.prototype.deleteAll;
  },
  'esnext.weak-map.from': function () {
    return WeakMap.from;
  },
  'esnext.weak-map.of': function () {
    return WeakMap.of;
  },
  'esnext.weak-set.add-all': function () {
    return WeakSet.prototype.addAll;
  },
  'esnext.weak-set.delete-all': function () {
    return WeakSet.prototype.deleteAll;
  },
  'esnext.weak-set.from': function () {
    return WeakSet.from;
  },
  'esnext.weak-set.of': function () {
    return WeakSet.of;
  },
  'web.atob': function () {
    function rejects(string) {
      try {
        atob(string);
      } catch (error) {
        return true;
      }
    }
    try {
      atob();
    } catch (error1) {
      try {
        atob('a');
      } catch (error2) {
        return error1 instanceof TypeError
          && error2.name === 'InvalidCharacterError'
          && atob.length === 1
          && atob('aGk=') === 'hi'
          && atob(' ') === ''
          && rejects('ab=c')
          && rejects('YQ=')
          && rejects('\u000B');
      }
    }
  },
  'web.btoa': function () {
    try {
      btoa();
    } catch (error1) {
      try {
        btoa('\u0100');
      } catch (error2) {
        return error2.name === 'InvalidCharacterError'
          && btoa.length === 1
          && btoa('hi') === 'aGk='
          && btoa(null) === 'bnVsbA==';
      }
    }
  },
  'web.clear-immediate': function () {
    return setImmediate && clearImmediate;
  },
  'web.dom-collections.for-each': function () {
    return (!GLOBAL.NodeList || (NodeList.prototype.forEach && NodeList.prototype.forEach === [].forEach))
      && (!GLOBAL.DOMTokenList || (DOMTokenList.prototype.forEach && DOMTokenList.prototype.forEach === [].forEach));
  },
  'web.dom-collections.iterator': function () {
    var DOMIterables = {
      AudioTrackList: 0,
      CSSRuleList: 0,
      CSSStyleDeclaration: 0,
      CSSValueList: 0,
      ClientRectList: 0,
      DOMRectList: 0,
      DOMStringList: 0,
      DOMTokenList: 1,
      DataTransferItemList: 0,
      FileList: 0,
      HTMLAllCollection: 0,
      HTMLCollection: 0,
      HTMLFormElement: 0,
      HTMLSelectElement: 0,
      MediaList: 0,
      MimeTypeArray: 0,
      NamedNodeMap: 0,
      NodeList: 1,
      PaintRequestList: 0,
      Plugin: 0,
      PluginArray: 0,
      SVGLengthList: 0,
      SVGNumberList: 0,
      SVGPathSegList: 0,
      SVGPointList: 0,
      SVGStringList: 0,
      SVGTransformList: 0,
      SourceBufferList: 0,
      StyleSheetList: 0,
      TextTrackCueList: 0,
      TextTrackList: 0,
      TouchList: 0,
      VideoTrackList: 0
    };
    for (var collection in DOMIterables) {
      if (GLOBAL[collection]) {
        if (
          !GLOBAL[collection].prototype[Symbol.iterator] ||
          GLOBAL[collection].prototype[Symbol.iterator] !== [].values
        ) return false;
        // the module adds `@@toStringTag` where the prototype has no own one
        if (!Object.getOwnPropertyDescriptor(GLOBAL[collection].prototype, Symbol.toStringTag)) return false;
        if (DOMIterables[collection] && (
          !GLOBAL[collection].prototype.keys ||
          !GLOBAL[collection].prototype.values ||
          !GLOBAL[collection].prototype.entries
        )) return false;
      }
    }
    return true;
  },
  'web.dom-exception.constructor': function () {
    return new DOMException() instanceof Error
      && new DOMException(1, 'DataCloneError').code === 25
      && String(new DOMException(1, 2)) === '2: 1'
      && DOMException.DATA_CLONE_ERR === 25
      && DOMException.prototype.DATA_CLONE_ERR === 25;
  },
  'web.dom-exception.stack': function () {
    return !('stack' in new Error('1')) || 'stack' in new DOMException();
  },
  'web.dom-exception.to-string-tag': function () {
    return typeof DOMException == 'function'
      && DOMException.prototype[Symbol.toStringTag] === 'DOMException';
  },
  // TODO: Remove this module from `core-js@4` since it's split to submodules
  'web.immediate': IMMEDIATE,
  'web.queue-microtask': function () {
    return Object.getOwnPropertyDescriptor(GLOBAL, 'queueMicrotask').value.length === 1;
  },
  'web.self': function () {
    // eslint-disable-next-line no-restricted-globals -- safe
    if (self !== GLOBAL) return false;
    if (!DESCRIPTORS) return true;
    var descriptor = Object.getOwnPropertyDescriptor(GLOBAL, 'self');
    if (!descriptor.get || !descriptor.enumerable) return false;
    try {
      // Bun and Deno getters accept invalid receivers
      // https://github.com/oven-sh/bun/issues/47793
      // https://github.com/denoland/deno/issues/37119
      descriptor.get.call({});
    } catch (error) {
      return error instanceof TypeError;
    }
    return false;
  },
  'web.set-immediate': IMMEDIATE,
  'web.set-interval': TIMERS,
  'web.set-timeout': TIMERS,
  'web.structured-clone': function () {
    function checkErrorsCloning(structuredCloneImplementation, $Error) {
      var error = new $Error();
      var test = structuredCloneImplementation({ a: error, b: error });
      return test && test.a === test.b && test.a instanceof $Error && test.a.stack === error.stack;
    }

    function checkNewErrorsCloningSemantic(structuredCloneImplementation) {
      var test = structuredCloneImplementation(new AggregateError([1], 'message', { cause: 3 }));
      return test.name === 'AggregateError' && test.errors[0] === 1 && test.message === 'message' && test.cause === 3;
    }

    var buffer = new ArrayBuffer(8);
    // Cloudflare Workers accept duplicate transfers and cannot clone files.
    try {
      structuredClone(buffer, { transfer: [buffer, buffer] });
      return false;
    } catch (error) {
      if (error.name !== 'DataCloneError' || buffer.byteLength !== 8) return false;
    }
    var clone = structuredClone(buffer, { transfer: [buffer] });
    return buffer.byteLength === 0 && clone.byteLength === 8
      && (typeof File != 'function' || structuredClone(new File([], 'test')) instanceof File)
      && checkErrorsCloning(structuredClone, Error)
      && checkErrorsCloning(structuredClone, DOMException)
      && checkNewErrorsCloningSemantic(structuredClone);
  },
  // TODO: Remove this module from `core-js@4` since it's split to submodules
  'web.timers': TIMERS,
  'web.url.constructor': URL_AND_URL_SEARCH_PARAMS_SUPPORT,
  'web.url.can-parse': [URL_AND_URL_SEARCH_PARAMS_SUPPORT, function () {
    try {
      URL.canParse();
    } catch (error) {
      // Deno 1.33 - 1.37.1 defines it as non-enumerable
      return URL.canParse.length === 1 && Object.prototype.propertyIsEnumerable.call(URL, 'canParse');
    }
  }],
  'web.url.parse': [URL_AND_URL_SEARCH_PARAMS_SUPPORT, function () {
    // Deno 2.9.8 still requires a URL receiver for a valid input.
    // https://github.com/denoland/deno/issues/37104
    var parse = URL.parse;
    return parse('https://example.com/').href === 'https://example.com/'
      // NodeJS 22.1 - 22.4 defines it as non-enumerable
      && Object.prototype.propertyIsEnumerable.call(URL, 'parse');
  }],
  // TODO: Remove this module from `core-js@4`: every engine that passes the `URL` constructor detection
  // has the native method, and the polyfill of the constructor defines its own
  'web.url.to-json': [URL_AND_URL_SEARCH_PARAMS_SUPPORT_LEGACY, function () {
    return URL.prototype.toJSON;
  }],
  'web.url-search-params.constructor': URL_AND_URL_SEARCH_PARAMS_SUPPORT,
  'web.url-search-params.delete': [URL_AND_URL_SEARCH_PARAMS_SUPPORT_LEGACY, function () {
    var params = new URLSearchParams('a=1&a=2&b=3');
    params['delete']('a', 1);
    // `undefined` case is a Chromium 117 bug
    // https://issues.chromium.org/issues/40278437
    params['delete']('b', undefined);
    return params + '' === 'a=2';
  }],
  'web.url-search-params.has': [URL_AND_URL_SEARCH_PARAMS_SUPPORT_LEGACY, function () {
    var params = new URLSearchParams('a=1');
    // `undefined` case is a Chromium 117 bug
    // https://issues.chromium.org/issues/40278437
    return params.has('a', 1) && !params.has('a', 2) && params.has('a', undefined);
  }],
  'web.url-search-params.size': [URL_AND_URL_SEARCH_PARAMS_SUPPORT_LEGACY, function () {
    return 'size' in URLSearchParams.prototype;
  }]
};
