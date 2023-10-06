'use strict';
var $ = require('../internals/export');
var uncurryThis = require('../internals/function-uncurry-this-clause');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var getPrototypeOf = require('../internals/object-get-prototype-of');
var setPrototypeOf = require('../internals/object-set-prototype-of');
var fails = require('../internals/fails');
var TO_STRING_TAG_SUPPORT = require('../internals/to-string-tag-support');
var ArrayBufferModule = require('../internals/array-buffer');
var arrayBufferByteLength = require('../internals/array-buffer-byte-length');
var notDetached = require('../internals/array-buffer-not-detached');
var detach = require('../internals/detach-transferable');
var PROPER_STRUCTURED_CLONE_TRANSFER = require('../internals/structured-clone-proper-transfer');
var toAbsoluteIndex = require('../internals/to-absolute-index');
var toLength = require('../internals/to-length');

var ArrayBuffer = ArrayBufferModule.ArrayBuffer;
var DataView = ArrayBufferModule.DataView;
var ArrayBufferPrototype = ArrayBuffer.prototype;
var DataViewPrototype = DataView.prototype;
// in NodeJS 0.11.0-0.11.3, `slice` is an own property of each buffer and fails on a missing or undefined argument
var OWN_SLICE = !ArrayBufferPrototype.slice && new ArrayBuffer(1).slice;
var nativeArrayBufferSlice = uncurryThis(ArrayBufferPrototype.slice || OWN_SLICE);
var getUint8 = uncurryThis(DataViewPrototype.getUint8);
var setUint8 = uncurryThis(DataViewPrototype.setUint8);

var LOST_PROTOTYPE = false;
var INCORRECT_SLICE = fails(function () {
  // FF < 46, NodeJS 0.11.0-0.11.3 and Safari < 12.1 take `undefined` as 0;
  // Rhino adds `byteLength` to negative fractional indices before truncating toward zero
  // https://github.com/mozilla/rhino/issues/2684
  var sliced = new ArrayBuffer(2).slice(-0.5, undefined);
  // Rhino < 1.8 loses the prototype. In newer engines a species constructor can deliberately return one with a null prototype.
  LOST_PROTOTYPE = getPrototypeOf(sliced) !== ArrayBufferPrototype;
  return LOST_PROTOTYPE || sliced.byteLength !== 2;
}) || !PROPER_STRUCTURED_CLONE_TRANSFER && !fails(function () {
  // V8 ~ Chrome < 52 and Safari < 14.1 return an empty buffer for a detached one
  // modern engines are not checked: a buffer detached on loading would invalidate the V8 protector
  var buffer = new ArrayBuffer(1);
  detach(buffer);
  buffer.slice();
});

var UNRELIABLE_LENGTH = INCORRECT_SLICE && fails(function () {
  // In Firefox 15 the prototype descriptor throws and repeated length checks are expensive.
  var descriptor = getOwnPropertyDescriptor(ArrayBufferPrototype, 'byteLength');
  // In Safari 10 a second length check can read @@toStringTag if argument conversion changed the prototype.
  return TO_STRING_TAG_SUPPORT && !(descriptor && descriptor.get);
});

// `ArrayBuffer.prototype.slice` method
// https://tc39.es/ecma262/#sec-arraybuffer.prototype.slice
$({ target: 'ArrayBuffer', proto: true, unsafe: true, forced: INCORRECT_SLICE }, {
  slice: function slice(start, end) {
    var length = arrayBufferByteLength(this);
    // A non-zero internal byte length rules out detachment.
    var checkDetached = UNRELIABLE_LENGTH || !length;
    // FF < 46, V8 ~ Chrome < 52 and Safari < 14.1 return an empty buffer for a detached one
    if (checkDetached) notDetached(this);
    var first = toAbsoluteIndex(start, length);
    var fin = toAbsoluteIndex(end === undefined ? length : end, length);
    var result;
    if (nativeArrayBufferSlice) {
      // the native method gets normalized indices: FF < 46 and other old engines take `undefined` as the end for 0,
      // NodeJS 0.11.0-0.11.3 converts arguments to int32
      result = nativeArrayBufferSlice(this, first, fin);
      // argument conversion or the species constructor may have detached the receiver
      if (checkDetached || !arrayBufferByteLength(this)) notDetached(this);
      if (OWN_SLICE) delete result.slice;
      if (LOST_PROTOTYPE && setPrototypeOf) setPrototypeOf(result, ArrayBufferPrototype);
      return result;
    }
    notDetached(this);
    result = new ArrayBuffer(toLength(fin - first));
    if (first >= fin) return result;
    var viewSource = new DataView(this);
    var viewTarget = new DataView(result);
    var index = 0;
    while (first < fin) {
      setUint8(viewTarget, index++, getUint8(viewSource, first++));
    } return result;
  },
});
