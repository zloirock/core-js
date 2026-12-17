'use strict';
var Int8Array = require('../internals/global-this').Int8Array;
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var $includes = require('../internals/array-includes').includes;
var fails = require('../internals/fails');

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

// Hermes skips converting `fromIndex` when `searchElement` is not numeric
var FORCED = !!Int8Array && fails(function () {
  var single = new Int8Array(1);
  // eslint-disable-next-line no-throw-literal -- required for testing
  var thrower = { valueOf: function () { throw 1; } };
  // eslint-disable-next-line unicorn/no-unnecessary-boolean-comparison -- require exactly false
  return new Int8Array(0).includes(0, thrower) !== false
    || single.includes() !== false
    || !fails(function () { single.includes('x', thrower); });
});

// `%TypedArray%.prototype.includes` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.includes
exportTypedArrayMethod('includes', function includes(searchElement /* , fromIndex */) {
  return $includes(aTypedArray(this), searchElement, arguments.length > 1 ? arguments[1] : undefined);
}, FORCED);
