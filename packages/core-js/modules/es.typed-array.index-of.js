'use strict';
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var getTypedArrayIndexOfFix = require('../internals/typed-array-fix-index-of');
var uncurryThis = require('../internals/function-uncurry-this');

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var fixNegativeZero = getTypedArrayIndexOfFix('indexOf');

// eslint-disable-next-line es/no-array-prototype-indexof -- safe
var $indexOf = uncurryThis([].indexOf);

// `%TypedArray%.prototype.indexOf` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.indexof
exportTypedArrayMethod('indexOf', function indexOf(searchElement /* , fromIndex */) {
  if (fixNegativeZero) return fixNegativeZero(this, arguments);
  return $indexOf(aTypedArray(this), searchElement, arguments.length > 1 ? arguments[1] : undefined) || 0;
}, !!fixNegativeZero);
