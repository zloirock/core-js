// @types: proposals/change-array-by-copy
'use strict';
var $ = require('../internals/export');
var call = require('../internals/function-call');
var aCallable = require('../internals/a-callable');
var toObject = require('../internals/to-object');
var isCallable = require('../internals/is-callable');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var createProperty = require('../internals/create-property');
var getBuiltInPrototypeMethod = require('../internals/get-built-in-prototype-method');
var addToUnscopables = require('../internals/add-to-unscopables');
var IS_CLOUDFLARE_OR_GAS = require('../internals/environment-is-cloudflare-or-gas');
var V8_VERSION = require('../internals/environment-v8-version');

var $Array = Array;
var isArray = $Array.isArray;
// eslint-disable-next-line es/no-array-prototype-tosorted -- safe
var nativeToSorted = $Array.prototype.toSorted;
// @dependency: es.array.sort
var sort = getBuiltInPrototypeMethod('Array', 'sort');
// V8 >= 10.6 uses `SetProperty` instead of `CreateDataPropertyOrThrow` for length 1 (and lengths above `kMaxFastArrayLength`).
// Probing with an indexed accessor on `Array.prototype` or `Object.prototype` invalidates V8's `NoElements` protector.
// https://issues.chromium.org/issues/572892457
var FORCED = (V8_VERSION ? V8_VERSION >= 106 : IS_CLOUDFLARE_OR_GAS) && isCallable(nativeToSorted);

// `Array.prototype.toSorted` method
// https://tc39.es/ecma262/#sec-array.prototype.tosorted
$({ target: 'Array', proto: true, forced: FORCED }, {
  toSorted: function toSorted(compareFn) {
    if (compareFn !== undefined) aCallable(compareFn);
    var O = toObject(this);
    var length = lengthOfArrayLike(O);
    if (length === 0) return [];
    if (length === 1) return [O[0]];
    if (FORCED && isArray(O)) return call(nativeToSorted, O, compareFn);
    var A = new $Array(length);
    var index = 0;
    for (; index < length; index++) createProperty(A, index, O[index]);
    return call(sort, A, compareFn);
  },
});

addToUnscopables('toSorted');
