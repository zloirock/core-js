'use strict';
var $ = require('../internals/export');
var uncurryThis = require('../internals/function-uncurry-this-clause');
var isArray = require('../internals/is-array');
var toObject = require('../internals/to-object');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var hasIndex = require('../internals/array-has-index');
var deletePropertyOrThrow = require('../internals/delete-property-or-throw');
var fails = require('../internals/fails');
var DESCRIPTORS = require('../internals/descriptors');

// eslint-disable-next-line es/no-object-defineproperty -- guarded by DESCRIPTORS
var defineProperty = Object.defineProperty;

var nativeReverse = uncurryThis([].reverse);
var test = [1, 2];
// Safari 12.0
// https://bugs.webkit.org/show_bug.cgi?id=188794
var SAFARI_BUG = nativeReverse && String(test) === String(test.reverse());

var INCORRECT_TO_LENGTH = fails(function () {
  var object;
  if (!DESCRIPTORS) {
    // ToUint32 wraps this negative length to just two elements.
    object = { 0: 1, 1: 2, length: -4294967294 };
    nativeReverse(object);
    return object[0] !== 1;
  }
  // Firefox 42-54, Safari 11-13 and Rhino 1.7.13 still limit positive lengths to 32 bits.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=924058
  // https://bugs.webkit.org/show_bug.cgi?id=211205
  // Check that a getter stops reverse. Index 1 also stops a clamped loop on its second step.
  object = defineProperty({ length: 2 }, 1, { get: function () { throw object; } });
  try {
    nativeReverse(object);
    return true;
  } catch (error) {
    if (error !== object) return true;
  }
  object.length = -4294967294;
  nativeReverse(object);
  object.length = 4294967297;
  defineProperty(object, 4294967296, { get: function () { throw test; } });
  try {
    nativeReverse(object);
    return true;
  } catch (error) {
    return error !== test;
  }
});

// `Array.prototype.reverse` method
// https://tc39.es/ecma262/#sec-array.prototype.reverse
$({ target: 'Array', proto: true, forced: SAFARI_BUG || INCORRECT_TO_LENGTH }, {
  reverse: function reverse() {
    var O = toObject(this);
    if (nativeReverse && isArray(O)) {
      // eslint-disable-next-line no-self-assign -- WebKit bug 188794
      if (SAFARI_BUG) O.length = O.length;
      return nativeReverse(O);
    }
    var lower = 0;
    var upper = lengthOfArrayLike(O) - 1;
    var lowerExists, lowerValue, upperExists, upperValue;
    while (lower < upper) {
      lowerExists = hasIndex(O, lower);
      if (lowerExists) lowerValue = O[lower];
      upperExists = hasIndex(O, upper);
      if (upperExists) upperValue = O[upper];
      if (upperExists) O[lower] = upperValue;
      else if (lowerExists) deletePropertyOrThrow(O, lower);
      if (lowerExists) O[upper] = lowerValue;
      else if (upperExists) deletePropertyOrThrow(O, upper);
      lower++;
      upper--;
    }
    return O;
  }
});
