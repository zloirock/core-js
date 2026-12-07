'use strict';
var Int8Array = require('../internals/global-this').Int8Array;
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var $indexOf = require('../internals/array-includes').indexOf;
var fails = require('../internals/fails');

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

// V8 < 5.1, FF < 47 (-0); Safari 10 - 13.1 (WebKit #213715); V8 5.4 - 5.8, Hermes (non-numeric `searchElement`)
var FORCED = !!Int8Array && fails(function () {
  var single = new Int8Array(1);
  // eslint-disable-next-line no-throw-literal -- required for testing
  var thrower = { valueOf: function () { throw 1; } };
  return 1 / single.indexOf(0, -0) === -Infinity
    || new Int8Array(0).indexOf(0, thrower) !== -1
    || single.indexOf() !== -1
    || !fails(function () { single.indexOf('x', thrower); });
});

// `%TypedArray%.prototype.indexOf` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.indexof
exportTypedArrayMethod('indexOf', function indexOf(searchElement /* , fromIndex */) {
  return $indexOf(aTypedArray(this), searchElement, arguments.length > 1 ? arguments[1] : undefined);
}, FORCED);
