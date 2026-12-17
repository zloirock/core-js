// @types: proposals/array-includes
'use strict';
var exportTypedArrayMethod = require('../internals/export-typed-array-method');
var aTypedArray = require('../internals/a-typed-array');
var $includes = require('../internals/array-includes').includes;
var fails = require('../internals/fails');

// Hermes skips converting `fromIndex` when `searchElement` is not numeric
var FORCED = fails(function () {
  /* eslint-disable es/no-array-prototype-includes -- required for testing */
  var single = new Int8Array(1);
  // eslint-disable-next-line no-throw-literal -- required for testing
  var thrower = { valueOf: function () { throw 1; } };
  return new Int8Array(0).includes(0, thrower)
    || single.includes() !== false
    || !fails(function () { single.includes('x', thrower); });
  /* eslint-enable es/no-array-prototype-includes -- required for testing */
});

// `%TypedArray%.prototype.includes` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.includes
exportTypedArrayMethod('includes', function includes(searchElement /* , fromIndex */) {
  return $includes(aTypedArray(this), searchElement, arguments.length > 1 ? arguments[1] : undefined);
}, FORCED);
