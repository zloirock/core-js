'use strict';
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var toAbsoluteIndex = require('../internals/to-absolute-index');
var fails = require('../internals/fails');

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

var FORCED = fails(function () {
  // eslint-disable-next-line es/no-typed-arrays -- required for testing
  var array = new Int8Array(1);
  // Rhino 1.8 returns a view on the source buffer
  // https://github.com/mozilla/rhino/pull/1905
  return array.slice().buffer === array.buffer;
});

// `%TypedArray%.prototype.slice` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.slice
exportTypedArrayMethod('slice', function slice(start, end) {
  var O = aTypedArray(this);
  var length = lengthOfArrayLike(O);
  var first = toAbsoluteIndex(start, length);
  var last = end === undefined ? length : toAbsoluteIndex(end, length);
  var C = getTypedArrayConstructor(O);
  var result = new C(last > first ? last - first : 0);
  for (var index = 0; first < last; first++, index++) result[index] = O[first];
  return result;
}, FORCED);
