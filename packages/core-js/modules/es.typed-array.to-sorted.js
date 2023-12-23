'use strict';
var globalThis = require('../internals/global-this');
var uncurryThis = require('../internals/function-uncurry-this');
var aCallable = require('../internals/a-callable');
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var getTypedArrayConstructor = require('../internals/get-typed-array-constructor');
var arrayFromConstructorAndList = require('../internals/array-from-constructor-and-list');
var fails = require('../internals/fails');

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var sort = uncurryThis(ArrayBufferViewCore.TypedArrayPrototype.sort);
var Float16Array = globalThis.Float16Array;

// V8 12.4 - 13.4 with `Float16Array` enabled (Deno 1.43 - 2.2.4) sorts its values by bits without a comparator
var FLOAT16_SORT_BY_BITS = !!Float16Array && fails(function () {
  return new Float16Array([1, -1]).toSorted()[0] !== -1;
});

// `%TypedArray%.prototype.toSorted` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.tosorted
exportTypedArrayMethod('toSorted', function toSorted(compareFn) {
  if (compareFn !== undefined) aCallable(compareFn);
  var O = aTypedArray(this);
  var A = arrayFromConstructorAndList(getTypedArrayConstructor(O), O);
  return sort(A, compareFn);
}, FLOAT16_SORT_BY_BITS);
