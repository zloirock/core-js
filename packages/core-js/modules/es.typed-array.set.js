'use strict';
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var ArrayBufferViewCore = require('../internals/array-buffer-view-core');
var classof = require('../internals/classof');
var wellKnownSymbol = require('../internals/well-known-symbol');
var notDetached = require('../internals/array-buffer-not-detached');
var isBigIntArray = require('../internals/is-big-int-array');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var toPositiveInteger = require('../internals/to-positive-integer');
var toObject = require('../internals/to-object');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var defineProperty = require('../internals/object-define-property').f;
var fails = require('../internals/fails');
var IS_NODE = require('../internals/environment-is-node');
var V8 = require('../internals/environment-v8-version');

var NATIVE_ARRAY_BUFFER_VIEWS = ArrayBufferViewCore.NATIVE_ARRAY_BUFFER_VIEWS;
var TypedArrayPrototype = ArrayBufferViewCore.TypedArrayPrototype;
var aTypedArray = ArrayBufferViewCore.aTypedArray;
var isTypedArray = ArrayBufferViewCore.isTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

var ceil = Math.ceil;
var max = Math.max;
var min = Math.min;
var process = IS_NODE && globalThis.process;
var structuredClone = globalThis.structuredClone;
var RangeError = globalThis.RangeError;
var TypeError = globalThis.TypeError;
var ArrayBuffer = globalThis.ArrayBuffer;
var SharedArrayBuffer = globalThis.SharedArrayBuffer;
var Int8Array = globalThis.Int8Array;
var Uint8Array = globalThis.Uint8Array;
var Uint8ClampedArray = globalThis.Uint8ClampedArray;
var Uint16Array = globalThis.Uint16Array;
var Uint32Array = globalThis.Uint32Array;
var Float32Array = globalThis.Float32Array;
var Float64Array = globalThis.Float64Array;
// eslint-disable-next-line no-restricted-properties -- guarded lookup of the native method
var isView = ArrayBuffer && ArrayBuffer.isView;
var Int8ArrayPrototype = Int8Array && Int8Array.prototype;
var $set = Int8ArrayPrototype && Int8ArrayPrototype.set;

// Own properties can shadow the native getters.
var nativeBuffer = uncurryThisAccessor(TypedArrayPrototype, 'buffer', 'get');
var nativeLength = uncurryThisAccessor(TypedArrayPrototype, 'length', 'get');
var getBuffer = nativeBuffer || function (view) { return view.buffer; };
var getLength = nativeLength || function (view) { return view.length; };
var getByteLength = uncurryThisAccessor(TypedArrayPrototype, 'byteLength', 'get') || function (view) { return view.byteLength; };
var getByteOffset = uncurryThisAccessor(TypedArrayPrototype, 'byteOffset', 'get') || function (view) { return view.byteOffset; };

// the limit of a temporary copy of overlapping elements, in bytes
var MAX_CHUNK_SIZE = 0x10000;

var GENERIC_SET = !fails(function () {
  // NodeJS 0.11.4 and 0.11.5 can hang on views of the same buffer, even in the overlap test below.
  if (process && process.versions && /^0\.11\.[45]$/.test(process.versions.node)) return true;
  var array = new Uint8ClampedArray(2);
  call($set, array, { length: 1, 0: 3 }, 1);
  return array[1] !== 3;
});

// https://issues.chromium.org/issues/42201283 and other
var TO_OBJECT_BUG = GENERIC_SET && NATIVE_ARRAY_BUFFER_VIEWS && fails(function () {
  var array = new Int8Array(2);
  array.set(1);
  array.set('2', 1);
  return array[0] !== 0 || array[1] !== 2;
});

// Firefox 41-53: the native method accepts detached views. V8 6.7+ already rejects them.
var CHECK_DETACHED = TO_OBJECT_BUG && (!V8 || V8 < 67);

// Old JSC has type-specific setters and may crash on .buffer access.
var float32Set, float64Set;
if (!GENERIC_SET && !IS_NODE && NATIVE_ARRAY_BUFFER_VIEWS && !nativeLength) {
  float32Set = Float32Array.prototype.set;
  float64Set = Float64Array.prototype.set;
}
var OWN_SET = float32Set && float64Set && float32Set !== $set && float64Set !== $set;

// Rhino 1.9 canonicalizes NaNs. Old JSC must also preserve the overlapping source.
var BAD_FLOAT_COPY = (OWN_SET || GENERIC_SET && NATIVE_ARRAY_BUFFER_VIEWS && isView) && fails(function () {
  var buffer = new ArrayBuffer(12);
  var words = new Uint32Array(buffer);
  var floats = new Float32Array(buffer);
  if (OWN_SET) {
    var descriptor = getOwnPropertyDescriptor(floats, 'length');
    if (!descriptor || descriptor.writable || descriptor.configurable || descriptor.value !== 3) return true;
  }
  words[0] = 0x7FDF0033;
  words[1] = 1;
  call(OWN_SET ? float32Set : $set, floats, new Float32Array(buffer, 0, 2), 1);
  return words[1] !== 0x7FDF0033 || words[2] !== 1;
});
var AVOID_BUFFER = OWN_SET && !BAD_FLOAT_COPY;
var NAN_BITS_BUG = GENERIC_SET && BAD_FLOAT_COPY;
var getTag = NAN_BITS_BUG && uncurryThisAccessor(TypedArrayPrototype, wellKnownSymbol('toStringTag'), 'get');

var corruptsOverlap = function (target, source) {
  source[2] = 1;
  call($set, target, source, 1);
  return target[3] !== 1;
};

// WebKit < 15.4: https://bugs.webkit.org/show_bug.cgi?id=233905
var OVERLAP_BUG = GENERIC_SET && isView && fails(function () {
  var buffer = new ArrayBuffer(4);
  return corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3));
});
// V8 ~ Chrome 92+: https://issues.chromium.org/issues/592152487
// JavaScriptCore: https://bugs.webkit.org/show_bug.cgi?id=333763
var COPY_BUG = OVERLAP_BUG || GENERIC_SET && SharedArrayBuffer && fails(function () {
  var buffer = new SharedArrayBuffer(8);
  if (corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3))) return true;
  // V8 also corrupts copies between fixed and length-tracking views of the same type.
  if (SharedArrayBuffer.prototype.grow) {
    var growable = new SharedArrayBuffer(4, { maxByteLength: 8 });
    if (corruptsOverlap(new Int8Array(growable), new Int8Array(growable, 0, 3))) return true;
  }
  // JavaScriptCore without structuredClone is WebKit < 15.4, already covered by the check above.
  if (!structuredClone) return false;
  var other = call(structuredClone, globalThis, buffer);
  new Uint8Array(other)[7] = 1;
  // JavaScriptCore misses overlap between different wrappers of the same shared data.
  // WebKit versions where structuredClone copies the shared data have this bug as well.
  return !new Uint8Array(buffer)[7] || corruptsOverlap(new Uint16Array(buffer), new Uint8Array(other, 0, 3));
});

// V8 < 6.2 reads shadowed properties on views of different types.
// Earlier versions also read the target length for other sources.
var VIEW_PROPERTIES_BUG = GENERIC_SET && NATIVE_ARRAY_BUFFER_VIEWS && !!nativeBuffer && fails(function () {
  var buffer = new ArrayBuffer(1);
  var target = new Int8Array(buffer);
  var source = defineProperty(new Uint8Array(buffer), 'BYTES_PER_ELEMENT', {
    get: function () { throw new TypeError('BYTES_PER_ELEMENT'); }
  });
  call($set, target, source);
});

var freshView = function (view, Constructor) {
  return new Constructor(getBuffer(view), getByteOffset(view), getLength(view));
};

var isShared = function (buffer) {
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
  // isView is faster than a tag check but also accepts DataView, which the getters reject.
  if (NATIVE_ARRAY_BUFFER_VIEWS && isView(src) && isView(target)) try {
    sourceBuffer = getBuffer(src);
    targetBuffer = getBuffer(target);
  } catch (error) { /* empty */ }
  if (NAN_BITS_BUG && targetBuffer) {
    var getType = getTag || classof;
    var type = getType(src);
    if ((type === 'Float32Array' || type === 'Float64Array') && type === getType(target)) {
      // Let the native method copy the bytes without converting NaNs to numbers.
      offset = toPositiveInteger(offset) * (type === 'Float32Array' ? 4 : 8);
      target = new Uint8Array(targetBuffer, getByteOffset(target), getByteLength(target));
      src = new Uint8Array(sourceBuffer, getByteOffset(src), getByteLength(src));
    }
  }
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
        var copy = new Source(count);
        call($set, copy, new Source(sourceBuffer, start, count));
        src = copy;
      }
    }
  }
  call($set, target, src, offset);
};

var checkDetached = function (target, src) {
  if (!getLength(target)) notDetached(getBuffer(target));
  // The native length getter rejects DataView.
  if (nativeLength && isView && isView(src)) {
    var sourceLength;
    try { sourceLength = nativeLength(src); } catch (error) { /* empty */ }
    if (sourceLength === 0) notDetached(getBuffer(src));
  }
};

// `%TypedArray%.prototype.set` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.set
exportTypedArrayMethod('set', GENERIC_SET ? function set(arrayLike /* , offset */) {
  var offset = arguments.length > 1 ? arguments[1] : undefined;
  var target = this;
  var src = arrayLike;
  if (TO_OBJECT_BUG) {
    aTypedArray(target);
    offset = toPositiveInteger(offset);
    if (CHECK_DETACHED) checkDetached(target, src);
    src = toObject(src);
  }
  if (VIEW_PROPERTIES_BUG && isView(target)) {
    var TargetConstructor = getTypedArrayConstructor(target);
    var SourceConstructor = isView(src) && getTypedArrayConstructor(src);
    if (TargetConstructor !== SourceConstructor) {
      target = freshView(target, TargetConstructor);
      if (SourceConstructor) src = freshView(src, SourceConstructor);
    }
  }
  return COPY_BUG || NAN_BITS_BUG ? setWithoutCorruption(target, src, offset) : call($set, target, src, offset);
} : function set(arrayLike /* , offset */) {
  var target = aTypedArray(this);
  var offset = toPositiveInteger(arguments.length > 1 ? arguments[1] : undefined);
  var length = getLength(target);
  if (!length) notDetached(getBuffer(target));
  var src = toObject(arrayLike);
  var sourceIsTypedArray = isTypedArray(src);
  var len = sourceIsTypedArray ? getLength(src) : lengthOfArrayLike(src);
  if (sourceIsTypedArray && !len) notDetached(getBuffer(src));
  var index = 0;
  if (len + offset > length) throw new RangeError('Wrong length');
  if (sourceIsTypedArray) {
    if (isBigIntArray(src) !== isBigIntArray(target)) throw new TypeError('Incompatible typed arrays');
    if (!len) return;
    var type = AVOID_BUFFER && classof(src);
    if (type === 'Float32Array' && classof(target) === type) return call(float32Set, target, src, offset);
    if (type === 'Float64Array' && classof(target) === type) return call(float64Set, target, src, offset);
    var buffer = !AVOID_BUFFER && getBuffer(src);
    var targetBuffer = !AVOID_BUFFER && getBuffer(target);
    var bytes = getByteLength(src) / len;
    var targetBytes = getByteLength(target) / length;
    var from = getByteOffset(src);
    var to = getByteOffset(target) + offset * targetBytes;
    // Copy the bytes of same-type elements to preserve their bit representation.
    if (!AVOID_BUFFER && bytes > 1 && Uint8Array && classof(src) === classof(target)) {
      len *= bytes;
      src = new Uint8Array(buffer, from, len);
      target = new Uint8Array(targetBuffer, to, len);
      offset = 0;
    }
    if (len > 1 && (AVOID_BUFFER || buffer === targetBuffer || isShared(buffer) && isShared(targetBuffer))) {
      // Copy backward where writes are ahead of reads, then forward elsewhere.
      // Round up the crossing point so the backward copy leaves unread bytes intact.
      var delta = targetBytes - bytes;
      var first = to - from + delta;
      var last = to - from + (len - 1) * delta;
      if (first > 0 || last > 0) {
        var start = first < 0 ? ceil((from - to) / delta) : 0;
        var end = last < 0 ? ceil((from - to) / delta) : len;
        if (start) len = start;
        else index = end;
        while (end > start) {
          end--;
          target[offset + end] = src[end];
        }
      }
    }
  }
  while (index < len) target[offset + index] = src[index++];
}, !GENERIC_SET || TO_OBJECT_BUG || COPY_BUG || NAN_BITS_BUG || VIEW_PROPERTIES_BUG);
