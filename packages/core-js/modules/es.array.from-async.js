'use strict';
var $ = require('../internals/export');
var fromAsync = require('../internals/array-from-async');
var fails = require('../internals/fails');
var IS_CLOUDFLARE_OR_GAS = require('../internals/environment-is-cloudflare-or-gas');
var V8_VERSION = require('../internals/environment-v8-version');
var wellKnownSymbol = require('../internals/well-known-symbol');

// eslint-disable-next-line es/no-array-fromasync -- safe
var nativeFromAsync = Array.fromAsync;
// V8 incorrectly closes iterators on step errors and retries failed cleanup.
// https://issues.chromium.org/issues/511947515
// Only a part of this can be detected synchronously, so use the V8 version where it is available.
var FORCED = V8_VERSION || IS_CLOUDFLARE_OR_GAS || !nativeFromAsync || fails(function () {
  // https://bugs.webkit.org/show_bug.cgi?id=271703
  var counter = 0;
  nativeFromAsync.call(function () {
    counter++;
    return [];
  }, { length: 0 }).then(undefined, function () { /* empty */ });
  if (counter !== 1) return true;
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
  iterable[wellKnownSymbol('asyncIterator')] = function () { return iterator; };
  nativeFromAsync.call(function () {
    iterator.next = iterator['return'];
    return [];
  }, iterable).then(undefined, function () { /* empty */ });
  return !correct;
});

// `Array.fromAsync` method
// https://tc39.es/ecma262/#sec-array.fromasync
$({ target: 'Array', stat: true, forced: FORCED }, {
  fromAsync: fromAsync
});
