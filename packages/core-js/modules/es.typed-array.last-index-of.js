'use strict';
var Int8Array = require('../internals/global-this').Int8Array;
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var apply = require('../internals/function-apply');
var $lastIndexOf = require('../internals/array-last-index-of');
var fails = require('../internals/fails');

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

// V8 < 5.1, FF < 47 (-0); Safari 10 - 13.1 (WebKit #213715); FF 37 - 52 (Mozilla #1317311); V8 5.4 - 5.8, Hermes
var FORCED = !!Int8Array && fails(function () {
  var sample = new Int8Array(2);
  // eslint-disable-next-line no-throw-literal -- required for testing
  var thrower = { valueOf: function () { throw 1; } };
  return 1 / sample.lastIndexOf(0, -0) === -Infinity
    || new Int8Array(0).lastIndexOf(0, thrower) !== -1
    || sample.lastIndexOf() !== -1
    || sample.lastIndexOf(0, undefined) !== 0
    || !fails(function () { sample.lastIndexOf('x', thrower); });
});

// `%TypedArray%.prototype.lastIndexOf` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.lastindexof
exportTypedArrayMethod('lastIndexOf', function lastIndexOf(searchElement /* , fromIndex */) {
  var length = arguments.length;
  return apply($lastIndexOf, aTypedArray(this), length > 1 ? [searchElement, arguments[1]] : [searchElement]);
}, FORCED);
