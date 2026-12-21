'use strict';
var $ = require('../internals/export');
var hasIndex = require('../internals/array-has-index');
var createProperty = require('../internals/create-property');
var isArray = require('../internals/is-array');
var uncurryThis = require('../internals/function-uncurry-this');
var aCallable = require('../internals/a-callable');
var toObject = require('../internals/to-object');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var deletePropertyOrThrow = require('../internals/delete-property-or-throw');
var toString = require('../internals/to-string');
var fails = require('../internals/fails');
var DESCRIPTORS = require('../internals/descriptors');
var internalSort = require('../internals/array-sort');
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var FF = require('../internals/environment-ff-version');
var IE_OR_EDGE = require('../internals/environment-is-ie-or-edge');
var V8 = require('../internals/environment-v8-version');
var WEBKIT = require('../internals/environment-webkit-version');

// eslint-disable-next-line es/no-object-defineproperty -- safe
var defineProperty = Object.defineProperty;
var test = [];
var nativeSort = uncurryThis(test.sort);

// IE8-
var FAILS_ON_UNDEFINED = fails(function () {
  test.sort(undefined);
});
// V8 bug
var FAILS_ON_NULL = fails(function () {
  test.sort(null);
});
// Old WebKit
var STRICT_METHOD = arrayMethodIsStrict('sort');

var USE_NATIVE_SORT = !fails(function () {
  // V8 < 7.6, Safari < 14.1 and Hermes move undefined even if the comparator throws
  var array = [undefined, 2, 1];
  try {
    nativeSort(array, function () { throw array; });
    return true;
  } catch (error) {
    if (error !== array || array[0] !== undefined) return true;
  }

  // Rhino treats -0 and NaN returned by the comparator as nonzero.
  // https://github.com/mozilla/rhino/issues/2626
  if (nativeSort([2, 1], function () { return -0; })[0] !== 2) return true;

  // Checking stability can be slow, so check engine versions first
  if (V8) return V8 < 70;
  if (FF && FF > 3) return;
  if (IE_OR_EDGE) return true;
  if (WEBKIT) return WEBKIT < 603;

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
      test.push({ k: chr + index, v: value });
    }
  }

  test.sort(function (a, b) { return b.v - a.v; });

  for (index = 0; index < test.length; index++) {
    chr = test[index].k.charAt(0);
    if (result.charAt(result.length - 1) !== chr) result += chr;
  }

  return result !== 'DGBEFHACIJK';
});

// https://github.com/tc39/ecma262/pull/4103
// Firefox < 52 (in 46 - 51 with a non-numeric comparator; in 15 unconditionally),
// Ladybird < 2026.48.0, Hermes and Rhino access index 0 for length 1
var ACCESSES_SINGLE_ELEMENT = USE_NATIVE_SORT && DESCRIPTORS && fails(function () {
  var noop = function () { return 0; };
  // eslint-disable-next-line no-throw-literal -- needed for testing
  var descriptor = { get: function () { throw 1; } };
  var array = defineProperty([0], 0, descriptor);
  var object = defineProperty({ length: 1 }, 0, descriptor);
  nativeSort(array);
  nativeSort(array, noop);
  nativeSort(object);
  nativeSort(object, noop);
});

// Firefox 21-41 uses ToUint32 on array-likes. The negative length wraps to just two elements.
var INCORRECT_TO_LENGTH = USE_NATIVE_SORT && fails(function () {
  var object = { 0: 2, 1: 1, length: -4294967294 };
  if (DESCRIPTORS) defineProperty(object, 1, { get: function () { throw object; } });
  nativeSort(object, function (x, y) { return x - y; });
  return object[0] !== 2;
});

var NATIVE_ARRAYS_ONLY = ACCESSES_SINGLE_ELEMENT || INCORRECT_TO_LENGTH;
var FORCED = FAILS_ON_UNDEFINED || !FAILS_ON_NULL || !STRICT_METHOD || !USE_NATIVE_SORT || NATIVE_ARRAYS_ONLY;

var getSortCompare = function (comparefn) {
  return function (x, y) {
    if (y === undefined) return -1;
    if (x === undefined) return 1;
    if (comparefn !== undefined) return +comparefn(x, y) || 0;
    var xString = toString(x);
    var yString = toString(y);
    return xString === yString ? 0 : xString > yString ? 1 : -1;
  };
};

// `Array.prototype.sort` method
// https://tc39.es/ecma262/#sec-array.prototype.sort
$({ target: 'Array', proto: true, forced: FORCED }, {
  sort: function sort(comparefn) {
    if (comparefn !== undefined) aCallable(comparefn);

    var array = toObject(this);

    var arrayLength;
    if (!USE_NATIVE_SORT || NATIVE_ARRAYS_ONLY) {
      arrayLength = lengthOfArrayLike(array);
      // https://github.com/tc39/ecma262/pull/4103
      if (arrayLength < 2) return array;
    }

    if (USE_NATIVE_SORT && (!NATIVE_ARRAYS_ONLY || isArray(array))) {
      return comparefn === undefined ? nativeSort(array) : nativeSort(array, comparefn);
    }

    var items = [];
    var itemsLength = 0;
    var index, element;

    for (index = 0; index < arrayLength; index++) {
      if (hasIndex(array, index)) {
        element = array[index];
        // avoid prototype index accessors on the scratch array while keeping packed writes in the common case
        if (hasIndex(items, itemsLength)) createProperty(items, itemsLength, element);
        else items[itemsLength] = element;
        itemsLength++;
      }
    }

    // Safari 5.1 does not update array `length` on `Object.defineProperty`
    items.length = itemsLength;

    internalSort(items, getSortCompare(comparefn));

    index = 0;

    while (index < itemsLength) array[index] = items[index++];
    while (index < arrayLength) deletePropertyOrThrow(array, index++);

    return array;
  }
});
