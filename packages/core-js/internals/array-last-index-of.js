'use strict';
/* eslint-disable es/no-array-prototype-lastindexof -- safe */
var apply = require('../internals/function-apply');
var hasIndex = require('../internals/array-has-index');
var isArray = require('../internals/is-array');
var requireObjectCoercible = require('../internals/require-object-coercible');
var toIndexedObject = require('../internals/to-indexed-object');
var toIntegerOrInfinity = require('../internals/to-integer-or-infinity');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var fails = require('../internals/fails');

var min = Math.min;
var $lastIndexOf = [].lastIndexOf;
var NEGATIVE_ZERO = !!$lastIndexOf && 1 / [1].lastIndexOf(1, -0) < 0;
var STRICT_METHOD = arrayMethodIsStrict('lastIndexOf');
// Hermes < 0.9, Rhino and MuJS convert `fromIndex` even if the array is empty
var CONVERTS_FROM_INDEX_OF_EMPTY = STRICT_METHOD && fails(function () {
  // eslint-disable-next-line no-throw-literal, unicorn/no-unused-builtin-method-return -- required for testing
  [].lastIndexOf(0, { valueOf: function () { throw 1; } });
});
// Safari 5.1 and MuJS treat explicit `undefined` as an omitted `fromIndex`
var IGNORES_UNDEFINED = STRICT_METHOD && fails(function () {
  return [1, 1].lastIndexOf(1, undefined) !== 0;
});
// V8 < 4.8, FF < 50, IE, Edge < 13, Safari < 14, Rhino < 1.8 and MuJS do not apply 53-bit `ToLength` to array-likes;
// present indices stop 32-bit truncating / saturating loops on the first iteration (including MuJS `INT_MAX`)
// https://bugs.webkit.org/show_bug.cgi?id=211205
var INCORRECT_TO_LENGTH = STRICT_METHOD && fails(function () {
  return $lastIndexOf.call({ 0: 0, length: -1 }, 0, 0) !== -1
    || $lastIndexOf.call({
      0: 0,
      2147483646: 0,
      4294967294: 0,
      4294967295: 0,
      4294967296: 0,
      length: 4294967297
    }, 0, 4294967296) !== 4294967296;
});
var FORCED = NEGATIVE_ZERO || CONVERTS_FROM_INDEX_OF_EMPTY || IGNORES_UNDEFINED || INCORRECT_TO_LENGTH || !STRICT_METHOD;

// `Array.prototype.lastIndexOf` method implementation
// https://tc39.es/ecma262/#sec-array.prototype.lastindexof
module.exports = FORCED ? function lastIndexOf(searchElement /* , fromIndex = @[*-1] */) {
  var fromIndex = arguments.length > 1 ? arguments[1] : undefined;
  var type = typeof fromIndex;
  // convert -0 to +0, keep the native fast path when `this` and `fromIndex` avoid native bugs;
  // check the receiver explicitly because `Reflect.apply` in Rhino does not throw on nullish `this`
  if (STRICT_METHOD
    // Rhino 1.7.13 throws a Java exception in Array.isArray on an undefined receiver
    && (!INCORRECT_TO_LENGTH || this !== undefined && isArray(this))
    && (!IGNORES_UNDEFINED || arguments.length < 2 || fromIndex !== undefined)
    && (!CONVERTS_FROM_INDEX_OF_EMPTY
      || fromIndex === undefined || fromIndex === null || type === 'number' || type === 'string' || type === 'boolean')) {
    return apply($lastIndexOf, requireObjectCoercible(this), arguments) || 0;
  }
  var O = toIndexedObject(this);
  var length = lengthOfArrayLike(O);
  if (length === 0) return -1;
  var index = length - 1;
  if (arguments.length > 1) index = min(index, toIntegerOrInfinity(fromIndex));
  if (index < 0) index = length + index;
  for (;index >= 0; index--) if (hasIndex(O, index) && O[index] === searchElement) return index || 0;
  return -1;
} : $lastIndexOf;
