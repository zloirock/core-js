'use strict';
var globalThis = require('../internals/global-this');
var shared = require('../internals/shared-store');
var isCallable = require('../internals/is-callable');
var create = require('../internals/object-create');
var objectKeys = require('../internals/object-keys');
var getPrototypeOf = require('../internals/object-get-prototype-of');
var defineBuiltIn = require('../internals/define-built-in');
var wellKnownSymbol = require('../internals/well-known-symbol');
var ENVIRONMENT = require('../internals/environment');
var IS_PURE = require('../internals/is-pure');

var USE_FUNCTION_CONSTRUCTOR = 'USE_FUNCTION_CONSTRUCTOR';
var ASYNC_ITERATOR = wellKnownSymbol('asyncIterator');
var AsyncIterator = globalThis.AsyncIterator;
var process = globalThis.process;
var versions = process && process.versions;
// windows and workers of Electron and NW.js can have CSP
var CHROMIUM = versions && (versions.nw || (versions.electron && process.type !== 'browser'));
var SERVER = ENVIRONMENT === 'DENO' || ENVIRONMENT === 'BUN' || (ENVIRONMENT === 'NODE' && !CHROMIUM);
var ALLOW_FUNCTION_CONSTRUCTOR = shared[USE_FUNCTION_CONSTRUCTOR] || globalThis[USE_FUNCTION_CONSTRUCTOR]
  || (SERVER && shared[USE_FUNCTION_CONSTRUCTOR] !== false && globalThis[USE_FUNCTION_CONSTRUCTOR] !== false);

var getPrototype = function (getIterable) {
  try {
    var iterable = getIterable();
    // unlike native streams, polyfills keep the state in own properties
    if (!objectKeys(iterable).length) {
      var prototype = getPrototypeOf(getPrototypeOf(iterable[ASYNC_ITERATOR]()));
      // skip prototypes from other realms
      if (getPrototypeOf(prototype) === Object.prototype) return prototype;
    }
  } catch (error) { /* empty */ }
};

// native streams are the only way to get it without the async generators syntax, compatible with CSP
var AsyncIteratorPrototype = shared.AsyncIteratorPrototype
  || (isCallable(AsyncIterator) && AsyncIterator.prototype)
  || getPrototype(function () {
    // usually native even if `ReadableStream` is polyfilled, but experimental without it, like `buffer.Blob` in NodeJS 16-17
    // skip polyfills like `blob-polyfill`, they can call `pull` immediately, see below
    if (isCallable(globalThis.ReadableStream) && !globalThis.Blob.prototype.stream.prototype) {
      // Even an empty string part invalidates V8's ArrayBufferDetaching protector in NodeJS.
      return new globalThis.Blob([]).stream();
    }
  })
  || getPrototype(function () {
    // `Blob#stream` is not allowed in the global scope of Cloudflare Workers
    // zero `highWaterMark` keeps polyfills from calling `pull` immediately, which can cause an unhandled rejection
    return new globalThis.ReadableStream({}, { highWaterMark: 0 });
  })
  // old server-side engines and environments with streams from other realms, like Jest
  || (ALLOW_FUNCTION_CONSTRUCTOR && getPrototype(function () {
    // eslint-disable-next-line no-new-func -- we have no alternatives without usage of modern syntax
    return Function('return async function*(){}.prototype')();
  }));

if (!AsyncIteratorPrototype) AsyncIteratorPrototype = {};
else if (IS_PURE) AsyncIteratorPrototype = create(AsyncIteratorPrototype);

if (!isCallable(AsyncIteratorPrototype[ASYNC_ITERATOR])) {
  defineBuiltIn(AsyncIteratorPrototype, ASYNC_ITERATOR, function () {
    return this;
  });
}

module.exports = AsyncIteratorPrototype;
