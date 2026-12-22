'use strict';
/* eslint-disable es/no-array-prototype-indexof -- required for testing */
var $ = require('../internals/export');
var uncurryThis = require('../internals/function-uncurry-this-clause');
var isArray = require('../internals/is-array');
var $indexOf = require('../internals/array-includes').indexOf;
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var fails = require('../internals/fails');

var nativeIndexOf = uncurryThis([].indexOf);
// eslint-disable-next-line es/no-object-setprototypeof -- detection
var setPrototypeOf = Object.setPrototypeOf;

var STRICT_METHOD = !!nativeIndexOf && arrayMethodIsStrict('indexOf');
// V8 < 4.8, FF < 50, IE, Edge < 15, Safari < 14, Rhino < 1.8 and MuJS do not apply 53-bit `ToLength` to array-likes;
// index `0` stops a `ToUint32` loop on the first iteration instead of scanning 2 ** 32 elements
// https://bugs.webkit.org/show_bug.cgi?id=211205
var INCORRECT_TO_LENGTH = STRICT_METHOD && fails(function () {
  return nativeIndexOf({ 0: 0, length: -1 }, 0) !== -1
    || nativeIndexOf({ 0: 0, 4294967296: 0, length: 4294967297 }, 0, 4294967296) !== 4294967296;
});
// V8 5.4 - 5.7 stops at the new length if the conversion of `fromIndex` shortens the array, missing inherited elements,
// and truncates `fromIndex` to 32 bits. Do not detect it by the latter, third-party shims can scan from a huge negative index
// https://issues.chromium.org/issues/40087066
var MISHANDLES_FROM_INDEX = STRICT_METHOD && !INCORRECT_TO_LENGTH && !!setPrototypeOf && fails(function () {
  var array = [0, 1];
  setPrototypeOf(array, { 1: 2 });
  return nativeIndexOf(array, 2, { valueOf: function () {
    // third-party shims can loop until the index equals the current length, keep it reachable
    array.length = 1;
    return 0;
  } }) !== 1 && '1' in array;
});
var FORCED = !STRICT_METHOD || INCORRECT_TO_LENGTH || MISHANDLES_FROM_INDEX
  || 1 / nativeIndexOf([1], 1, -0) < 0
  // Safari < 14, PhantomJS, Hermes < 0.9, Rhino and MuJS convert `fromIndex` even if the array is empty
  // https://bugs.webkit.org/show_bug.cgi?id=213715
  || fails(function () {
    // eslint-disable-next-line no-throw-literal -- required for testing
    nativeIndexOf([], 0, { valueOf: function () { throw 1; } });
  });

// `Array.prototype.indexOf` method
// https://tc39.es/ecma262/#sec-array.prototype.indexof
$({ target: 'Array', proto: true, forced: FORCED }, {
  indexOf: function indexOf(searchElement /* , fromIndex = 0 */) {
    var fromIndex = arguments.length > 1 ? arguments[1] : undefined;
    var type = typeof fromIndex;
    return STRICT_METHOD
      // Rhino 1.7.13 throws a Java exception in Array.isArray on an undefined receiver
      && (!INCORRECT_TO_LENGTH || this !== undefined && isArray(this))
      // the conversion of an object can shorten the array, V8 3.31 - 4.6 and 5.4 - 5.7 miss inherited elements then
      && (fromIndex === undefined || fromIndex === null || type === 'number' || type === 'string' || type === 'boolean')
      && !(MISHANDLES_FROM_INDEX && fromIndex < -0x80000000)
      // convert -0 to +0, keep the native fast path when `this` and `fromIndex` avoid native bugs
      ? nativeIndexOf(this, searchElement, fromIndex) || 0
      : $indexOf(this, searchElement, fromIndex);
  }
});
