'use strict';
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var getTypedArrayIndexOfFix = require('../internals/typed-array-fix-index-of');
var uncurryThis = require('../internals/function-uncurry-this');

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var fixNegativeZero = getTypedArrayIndexOfFix('lastIndexOf');

// eslint-disable-next-line es/no-array-prototype-lastindexof -- safe
var $lastIndexOf = uncurryThis([].lastIndexOf);

// `%TypedArray%.prototype.lastIndexOf` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.lastindexof
exportTypedArrayMethod('lastIndexOf', function lastIndexOf(searchElement /* , fromIndex */) {
  if (fixNegativeZero) return fixNegativeZero(this, arguments);
  var O = aTypedArray(this);
  return (arguments.length > 1 ? $lastIndexOf(O, searchElement, arguments[1]) : $lastIndexOf(O, searchElement)) || 0;
}, !!fixNegativeZero);
