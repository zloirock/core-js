'use strict';
var $ = require('../internals/export');
var call = require('../internals/function-call');
var fails = require('../internals/fails');
var aCallable = require('../internals/a-callable');
var isArray = require('../internals/is-array');
var isCallable = require('../internals/is-callable');
var toIndexedObject = require('../internals/to-indexed-object');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var createProperty = require('../internals/create-property');
var getBuiltInPrototypeMethod = require('../internals/get-built-in-prototype-method');
var addToUnscopables = require('../internals/add-to-unscopables');
var IS_CLOUDFLARE_OR_GAS = require('../internals/environment-is-cloudflare-or-gas');
var V8_VERSION = require('../internals/environment-v8-version');

var $Array = Array;
// eslint-disable-next-line es/no-array-prototype-tosorted -- safe
var nativeToSorted = $Array.prototype.toSorted;
var sort = getBuiltInPrototypeMethod('Array', 'sort');
var HAS_NATIVE = isCallable(nativeToSorted);
// Rhino treats -0 and NaN returned by the comparator as nonzero.
// https://github.com/mozilla/rhino/issues/2626
var BROKEN_ON_TIES = HAS_NATIVE && fails(function () {
  return call(nativeToSorted, [2, 1], function () { return -0; })[0] !== 2;
});
// V8 >= 10.6 uses `SetProperty` instead of `CreateDataPropertyOrThrow` for length 1 (and lengths above `kMaxFastArrayLength`).
// Probing with an indexed accessor on `Array.prototype` or `Object.prototype` invalidates V8's `NoElements` protector.
// https://issues.chromium.org/issues/572892457
var USE_NATIVE = HAS_NATIVE && !BROKEN_ON_TIES && (V8_VERSION ? V8_VERSION >= 106 : IS_CLOUDFLARE_OR_GAS);

// `Array.prototype.toSorted` method
// https://tc39.es/ecma262/#sec-array.prototype.tosorted
$({ target: 'Array', proto: true, forced: USE_NATIVE || BROKEN_ON_TIES }, {
  toSorted: function toSorted(compareFn) {
    if (compareFn !== undefined) aCallable(compareFn);
    var O = toIndexedObject(this);
    var length = lengthOfArrayLike(O);
    if (length === 0) return [];
    if (length === 1) return [O[0]];
    if (USE_NATIVE && isArray(O)) return call(nativeToSorted, O, compareFn);
    var A = new $Array(length);
    var index = 0;
    for (; index < length; index++) createProperty(A, index, O[index]);
    return call(sort, A, compareFn);
  }
});

addToUnscopables('toSorted');
