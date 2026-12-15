'use strict';
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var classof = require('../internals/classof');
var isBigIntArray = require('../internals/is-big-int-array');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var toPositiveInteger = require('../internals/to-positive-integer');
var toObject = require('../internals/to-object');
var arraySlice = require('../internals/array-slice');
var defineProperty = require('../internals/object-define-property').f;
var fails = require('../internals/fails');
var IS_NODE = require('../internals/environment-is-node');

var RangeError = globalThis.RangeError;
var TypeError = globalThis.TypeError;
var max = Math.max;
var min = Math.min;
var ArrayBuffer = globalThis.ArrayBuffer;
var isView = ArrayBuffer && ArrayBuffer.isView;
var SharedArrayBuffer = globalThis.SharedArrayBuffer;
var Int8Array = globalThis.Int8Array;
var Uint8Array = globalThis.Uint8Array;
var Int8ArrayPrototype = Int8Array && Int8Array.prototype;
var $set = Int8ArrayPrototype && Int8ArrayPrototype.set;
var NATIVE_ARRAY_BUFFER_VIEWS = ArrayBufferViewCore.NATIVE_ARRAY_BUFFER_VIEWS;
var aTypedArray = ArrayBufferViewCore.aTypedArray;
var isTypedArray = ArrayBufferViewCore.isTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var TypedArrayPrototype = ArrayBufferViewCore.TypedArrayPrototype;
// The native method reads internal slots, and the properties of a view can be redefined.
var nativeGetter = function (key) {
  return uncurryThisAccessor(TypedArrayPrototype, key, 'get') || function (view) {
    return view[key];
  };
};
var getBuffer = nativeGetter('buffer');
var getByteLength = nativeGetter('byteLength');
var getByteOffset = nativeGetter('byteOffset');
var getLength = nativeGetter('length');
// the limit of a temporary copy of overlapping elements, in bytes
var MAX_CHUNK_SIZE = 0x10000;

var WORKS_WITH_OBJECTS_AND_GENERIC_ON_TYPED_ARRAYS = !fails(function () {
  // NodeJS 0.11.4 and 0.11.5 can hang on views of the same buffer, even in the overlap test below.
  var process = IS_NODE && globalThis.process;
  if (process && process.versions && /^0\.11\.[45]$/.test(process.versions.node)) return true;
  // eslint-disable-next-line es/no-typed-arrays -- required for testing
  var array = new Uint8ClampedArray(2);
  call($set, array, { length: 1, 0: 3 }, 1);
  return array[1] !== 3;
});

// https://issues.chromium.org/issues/42201283 and other
var TO_OBJECT_BUG = WORKS_WITH_OBJECTS_AND_GENERIC_ON_TYPED_ARRAYS && NATIVE_ARRAY_BUFFER_VIEWS && fails(function () {
  var array = new Int8Array(2);
  array.set(1);
  array.set('2', 1);
  return array[0] !== 0 || array[1] !== 2;
});

var corruptsOverlap = function (target, source) {
  source[2] = 1;
  call($set, target, source, 1);
  return target[3] !== 1;
};

// WebKit < 15.4: https://bugs.webkit.org/show_bug.cgi?id=233905
var OVERLAP_BUG = WORKS_WITH_OBJECTS_AND_GENERIC_ON_TYPED_ARRAYS && isView && fails(function () {
  var buffer = new ArrayBuffer(4);
  return corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3));
});
// V8 ~ Chrome 92+: https://issues.chromium.org/issues/592152487
// JavaScriptCore: https://bugs.webkit.org/show_bug.cgi?id=333763
var COPY_BUG = OVERLAP_BUG || WORKS_WITH_OBJECTS_AND_GENERIC_ON_TYPED_ARRAYS && SharedArrayBuffer && fails(function () {
  var buffer = new SharedArrayBuffer(8);
  if (corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3))) return true;
  // V8 also corrupts copies between fixed and length-tracking views of the same type.
  if (SharedArrayBuffer.prototype.grow) {
    var growable = new SharedArrayBuffer(4, { maxByteLength: 8 });
    if (corruptsOverlap(new Int8Array(growable), new Int8Array(growable, 0, 3))) return true;
  }
  // JavaScriptCore without structuredClone is WebKit < 15.4, already covered by the check above.
  if (!globalThis.structuredClone) return false;
  var other = globalThis.structuredClone(buffer);
  new Uint8Array(other)[7] = 1;
  // JavaScriptCore misses overlap between different wrappers of the same shared data.
  // WebKit versions where structuredClone copies the shared data have this bug as well.
  return !new Uint8Array(buffer)[7] || corruptsOverlap(new globalThis.Uint16Array(buffer), new Uint8Array(other, 0, 3));
});

// V8 < 6.2 reads properties of views of different types instead of their internal slots,
// early versions - also the length of the target with any other source.
// Views of the same memory can be created only with the native getters of `%TypedArray%.prototype`
var VIEW_PROPERTIES_BUG = WORKS_WITH_OBJECTS_AND_GENERIC_ON_TYPED_ARRAYS && NATIVE_ARRAY_BUFFER_VIEWS
  && !!uncurryThisAccessor(TypedArrayPrototype, 'buffer', 'get') && fails(function () {
  var buffer = new ArrayBuffer(1);
  call($set, new Int8Array(buffer), defineProperty(new Uint8Array(buffer), 'BYTES_PER_ELEMENT', { get: function () {
    throw new TypeError('BYTES_PER_ELEMENT');
  } }));
});

// a view of the same memory without redefined properties
var freshView = function (view, Constructor) {
  return new Constructor(getBuffer(view), getByteOffset(view), getLength(view));
};

var isShared = function (buffer) {
  // the cheap check first, almost all buffers are not shared
  return !(ArrayBuffer && buffer instanceof ArrayBuffer) && classof(buffer) === 'SharedArrayBuffer';
};

// Elements of the same size are copied from the end by chunks, like memmove.
// A chunk that is not larger than the gap between the views does not overlap its destination.
var copyFromEnd = function (target, Source, buffer, start, count, offset, gap) {
  var size = Source.BYTES_PER_ELEMENT;
  var chunk = max(gap, MAX_CHUNK_SIZE / size);
  var tempLength = min(count, chunk);
  var temp = chunk > gap && new Source(tempLength);
  var part, view;
  while (count) {
    part = min(count, chunk);
    count -= part;
    view = new Source(buffer, start + count * size, part);
    if (temp) {
      // only the last part can be shorter than the others
      if (part < tempLength) temp = new Source(part);
      call($set, temp, view);
      view = temp;
    }
    call($set, target, view, offset + count);
  }
};

var setWithoutCorruption = function (target, src, offset) {
  var sourceBuffer, targetBuffer;
  // The native check of views is many times faster than the check by the tag.
  // The getters of typed arrays throw on DataView.
  if (NATIVE_ARRAY_BUFFER_VIEWS && isView(src) && isView(target)) try {
    sourceBuffer = getBuffer(src);
    targetBuffer = getBuffer(target);
  } catch (error) { /* empty */ }
  // This cheap check goes first: almost all buffers are instances of ArrayBuffer, the rest are shared.
  // Distinct SharedArrayBuffer objects can refer to the same memory.
  if (targetBuffer && (OVERLAP_BUG && sourceBuffer === targetBuffer
    || !(sourceBuffer instanceof ArrayBuffer) && !(targetBuffer instanceof ArrayBuffer))) {
    offset = toPositiveInteger(offset);
    var count = getLength(src);
    var targetLength = getLength(target);
    var size = getByteLength(src) / count;
    var targetSize = getByteLength(target) / targetLength;
    var delta = targetSize - size;
    var start = getByteOffset(src);
    var dest = getByteOffset(target) + offset * targetSize;
    var shift = dest - start;
    // A forward copy is wrong only when it writes over source elements that are not read yet.
    // The native method rejects mixed Number and BigInt views before allocating a copy.
    if (count <= targetLength - offset && start < dest + count * targetSize && dest < start + count * size
      && (shift + delta > 0 || shift + (count - 1) * delta > 0) && typeof src[0] === typeof target[0]) {
      var Source = getTypedArrayConstructor(target) && getTypedArrayConstructor(src);
      // The source length is fixed before copying, even if another agent grows its buffer.
      if (Source) {
        if (!delta) return copyFromEnd(target, Source, sourceBuffer, start, count, offset, shift / size);
        call($set, src = new Source(count), new Source(sourceBuffer, start, count));
      }
    }
  }
  call($set, target, src, offset);
};

// `%TypedArray%.prototype.set` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.set
exportTypedArrayMethod('set', function set(arrayLike /* , offset */) {
  var offset = arguments.length > 1 ? arguments[1] : undefined;
  var target = this;
  var src = arrayLike;
  if (WORKS_WITH_OBJECTS_AND_GENERIC_ON_TYPED_ARRAYS) {
    if (TO_OBJECT_BUG) {
      aTypedArray(target);
      offset = toPositiveInteger(offset);
      src = toObject(src);
    }
    // The native method gets views of the same memory without redefined properties.
    if (VIEW_PROPERTIES_BUG && isView(target)) {
      var TargetConstructor = getTypedArrayConstructor(target);
      var SourceConstructor = isView(src) && getTypedArrayConstructor(src);
      if (TargetConstructor !== SourceConstructor) {
        target = freshView(target, TargetConstructor);
        if (SourceConstructor) src = freshView(src, SourceConstructor);
      }
    }
    return COPY_BUG ? setWithoutCorruption(target, src, offset) : call($set, target, src, offset);
  }
  aTypedArray(target);
  offset = toPositiveInteger(offset);
  src = toObject(src);
  var sourceIsTypedArray = isTypedArray(src);
  var length = getLength(target);
  var len = sourceIsTypedArray ? getLength(src) : lengthOfArrayLike(src);
  var index = 0;
  if (len + offset > length) throw new RangeError('Wrong length');
  if (sourceIsTypedArray) {
    if (isBigIntArray(src) !== isBigIntArray(target)) throw new TypeError('Incompatible typed arrays');
    var buffer = getBuffer(src);
    var targetBuffer = getBuffer(target);
    var bytes = getByteLength(src) / len;
    var targetBytes = getByteLength(target) / length;
    var from = getByteOffset(src);
    var to = getByteOffset(target) + offset * targetBytes;
    // Copy the bytes of same-type elements to preserve their bit representation.
    if (bytes > 1 && Uint8Array && classof(src) === classof(target)) {
      len *= bytes;
      src = new Uint8Array(buffer, from, len);
      target = new Uint8Array(targetBuffer, to, len);
      offset = 0;
    }
    if (buffer === targetBuffer || isShared(buffer) && isShared(targetBuffer)) {
      if (bytes === targetBytes) {
        // Elements of the same size are moved in place, from the end when the target is after the source.
        if (to > from) {
          while (len--) target[offset + len] = src[len];
          return;
        }
      } else if (from < to + len * targetBytes && to < from + len * bytes) {
        var Source = getTypedArrayConstructor(src);
        // a view of another realm has no known constructor
        src = Source ? new Source(src) : arraySlice(src);
      }
    }
  }
  while (index < len) target[offset + index] = src[index++];
}, !WORKS_WITH_OBJECTS_AND_GENERIC_ON_TYPED_ARRAYS || TO_OBJECT_BUG || COPY_BUG || VIEW_PROPERTIES_BUG);
