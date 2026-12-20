'use strict';
var uncurryThisClause = require('../internals/function-uncurry-this-clause');
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var aCallable = require('../internals/a-callable');
var arraySlice = require('../internals/array-slice-simple');
var internalSort = require('../internals/array-sort');
var exportTypedArrayMethod = require('../internals/export-typed-array-method');
var aTypedArray = require('../internals/a-typed-array');
var FF = require('../internals/environment-ff-version');
var IE_OR_EDGE = require('../internals/environment-is-ie-or-edge');
var V8 = require('../internals/environment-v8-version');
var WEBKIT = require('../internals/environment-webkit-version');

var $Uint16Array = Uint16Array;
var Float16Array = globalThis.Float16Array;
var nativeSort = uncurryThisClause($Uint16Array.prototype.sort);

// WebKit
var ACCEPT_INCORRECT_ARGUMENTS = !!nativeSort && !(fails(function () {
  nativeSort(new $Uint16Array(2), null);
}) && fails(function () {
  nativeSort(new $Uint16Array(2), {});
}));

// the sort below runs `nativeSort` on every class, which the own method of `Uint16Array` in Rhino 1.8 rejects
var STABLE_SORT = !!nativeSort && !fails(function () {
  nativeSort(new Float32Array(1));
  // feature detection can be too slow, so check engines versions
  if (V8) return V8 < 74;
  if (FF) return FF < 67;
  if (IE_OR_EDGE) return true;
  if (WEBKIT) return WEBKIT < 602;

  var array = new $Uint16Array(516);
  var expected = Array(516);
  var index, mod;

  for (index = 0; index < 516; index++) {
    mod = index % 4;
    array[index] = 515 - index;
    expected[index] = index - 2 * mod + 3;
  }

  nativeSort(array, function (a, b) {
    return (a / 4 | 0) - (b / 4 | 0);
  });

  for (index = 0; index < 516; index++) {
    if (array[index] !== expected[index]) return true;
  }
});

// V8 12.4 - 13.4 with `Float16Array` enabled (Deno 1.43 - 2.2.4) sorts its values by bits without a comparator
var FLOAT16_SORT_BY_BITS = !!nativeSort && !!Float16Array && fails(function () {
  return nativeSort(new Float16Array([1, -1]))[0] !== -1;
});

var getSortCompare = function (comparefn) {
  return function (x, y) {
    if (comparefn !== undefined) return +comparefn(x, y) || 0;
    // eslint-disable-next-line no-self-compare -- NaN check
    if (y !== y) return x !== x ? 0 : -1;
    // eslint-disable-next-line no-self-compare -- NaN check
    if (x !== x) return 1;
    if (x === 0 && y === 0) return 1 / x > 0 ? (1 / y > 0 ? 0 : 1) : (1 / y > 0 ? -1 : 0);
    return x > y ? 1 : x < y ? -1 : 0;
  };
};

// `%TypedArray%.prototype.sort` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.sort
exportTypedArrayMethod('sort', function sort(comparefn) {
  if (comparefn !== undefined) aCallable(comparefn);
  if (STABLE_SORT && !FLOAT16_SORT_BY_BITS) return nativeSort(this, comparefn);

  var array = aTypedArray(this);
  var list = internalSort(arraySlice(array), getSortCompare(comparefn));
  for (var index = 0; index < list.length; index++) array[index] = list[index];
  return array;
}, !STABLE_SORT || ACCEPT_INCORRECT_ARGUMENTS || FLOAT16_SORT_BY_BITS);
