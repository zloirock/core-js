'use strict';
var IS_PURE = require('../internals/is-pure');
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var getBuiltIn = require('../internals/get-built-in');
var getBuiltInPrototypeMethod = require('../internals/get-built-in-prototype-method');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this-clause');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var getPrototypeOf = require('../internals/object-get-prototype-of');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var fails = require('../internals/fails');
var uid = require('../internals/uid');
var isCallable = require('../internals/is-callable');
var isConstructor = require('../internals/is-constructor');
var isNullOrUndefined = require('../internals/is-null-or-undefined');
var isObject = require('../internals/is-object');
var isRawJSON = require('../internals/is-raw-json');
var isSymbol = require('../internals/is-symbol');
var getIteratorRecord = require('../internals/get-iterator-record');
var iterateSimple = require('../internals/iterate-simple');
var anObject = require('../internals/an-object');
var classof = require('../internals/classof');
var InternalStateModule = require('../internals/internal-state');
var hasOwn = require('../internals/has-own-property');
var createProperty = require('../internals/create-property');
var createNonEnumerableProperty = require('../internals/create-non-enumerable-property');
var defineProperty = require('../internals/object-define-property').f;
var lengthOfArrayLike = require('../internals/length-of-array-like');
var validateArgumentsLength = require('../internals/validate-arguments-length');
var getRegExpFlags = require('../internals/regexp-get-flags');
var getRegExpSource = require('../internals/regexp-get-source');
var MapHelpers = require('../internals/map-helpers');
var SetHelpers = require('../internals/set-helpers');
var mapIterate = require('../internals/map-iterate');
var setIterate = require('../internals/set-iterate');
var detachTransferable = require('../internals/detach-transferable');
var isDetached = require('../internals/array-buffer-is-detached');
var arrayBufferByteLength = require('../internals/array-buffer-byte-length');
var copyBytes = require('../internals/array-buffer-copy-bytes');
var ENVIRONMENT = require('../internals/environment');
var ERROR_STACK_INSTALLABLE = require('../internals/error-stack-installable');
var PROPER_STRUCTURED_CLONE_TRANSFER = require('../internals/structured-clone-proper-transfer');

var Object = globalThis.Object;
var Array = globalThis.Array;
var Date = globalThis.Date;
var Error = globalThis.Error;
var TypeError = globalThis.TypeError;
var PerformanceMark = globalThis.PerformanceMark;
var DOMException = getBuiltIn('DOMException');
var Map = MapHelpers.Map;
var mapHas = MapHelpers.has;
var mapGet = MapHelpers.get;
var mapSet = MapHelpers.set;
var mapRemove = MapHelpers.remove;
var Set = SetHelpers.Set;
var setAdd = SetHelpers.add;
var setHas = SetHelpers.has;
var setRemove = SetHelpers.remove;
var objectKeys = getBuiltIn('Object', 'keys');
var push = uncurryThis([].push);
var thisBooleanValue = uncurryThis(true.valueOf);
var thisNumberValue = uncurryThis(1.1.valueOf);
var thisStringValue = uncurryThis(''.valueOf);
var thisTimeValue = uncurryThis(Date.prototype.getTime);
var PERFORMANCE_MARK = uid('structuredClone');
var DATA_CLONE_ERROR = 'DataCloneError';
var TRANSFERRING = 'Transferring';
var TRANSFER_BUFFERS = {};
var SHARED_OBJECTS = {};
// Native validation finishes before serialization reaches this getter, without transferring anything.
var transferCheck = PROPER_STRUCTURED_CLONE_TRANSFER && defineProperty({}, 'value', {
  enumerable: true,
  get: function () { throw transferCheck; }
});

var checkBasicSemantic = function (structuredCloneImplementation) {
  return !fails(function () {
    var set1 = new globalThis.Set([7]);
    var set2 = structuredCloneImplementation(set1);
    var number = structuredCloneImplementation(Object(7));
    return set2 === set1 || !set2.has(7) || !isObject(number) || +number !== 7;
  }) && structuredCloneImplementation;
};

var checkErrorsCloning = function (structuredCloneImplementation, $Error) {
  return !fails(function () {
    var error = new $Error();
    var test = structuredCloneImplementation({ a: error, b: error });
    return !(test && test.a === test.b && test.a instanceof $Error && test.a.stack === error.stack);
  });
};

// https://github.com/whatwg/html/pull/5749
var checkNewErrorsCloningSemantic = function (structuredCloneImplementation) {
  return !fails(function () {
    var test = structuredCloneImplementation(new globalThis.AggregateError([1], PERFORMANCE_MARK, { cause: 3 }));
    return test.name !== 'AggregateError' || test.errors[0] !== 1 || test.message !== PERFORMANCE_MARK || test.cause !== 3;
  });
};

// FF94+, Safari 15.4+, Chrome 98+, NodeJS 17.0+, Deno 1.13+
// FF<103 and Safari implementations can't clone errors
// https://bugzilla.mozilla.org/show_bug.cgi?id=1556604
// FF103 can clone errors, but `.stack` of clone is an empty string
// https://bugzilla.mozilla.org/show_bug.cgi?id=1778762
// FF104+ fixed it on usual errors, but not on DOMExceptions
// https://bugzilla.mozilla.org/show_bug.cgi?id=1777321
// Chrome <102 returns `null` if cloned object contains multiple references to one error
// https://issues.chromium.org/issues/42202488
// NodeJS implementation can't clone DOMExceptions
// https://github.com/nodejs/node/issues/41038
// only FF103+ supports new (html/5749) error cloning semantic
var nativeStructuredClone = globalThis.structuredClone;
var nativeRestrictedStructuredClone = checkBasicSemantic(nativeStructuredClone);
// modern engines trust any `structuredClone` with transfers, but not one that fails basic cloning
var PROPER_TRANSFER = PROPER_STRUCTURED_CLONE_TRANSFER && !!nativeRestrictedStructuredClone;
// Deno 1.13 can transfer MessagePorts even though ArrayBuffer transfer is unavailable.
// https://github.com/denoland/deno/pull/11840
var NATIVE_TRANSFER = PROPER_TRANSFER || ENVIRONMENT === 'DENO' && !!nativeRestrictedStructuredClone;
// Native preflight relies on transfer-list validation preceding serialization.
// Deno validates non-buffer entries after serialization, so the sentinel getter
// hides invalid entries; newer Deno also detaches ArrayBuffers before the getter.
// Deno 1.13 additionally wraps getter exceptions in DataCloneError, losing the sentinel.
// Probe with a harmless invalid entry and record getter access without throwing.
// If serialization starts, skip native preflight and use the type checks below.
var PROPER_TRANSFER_VALIDATION = PROPER_TRANSFER && !fails(function () {
  var serialized = false;
  var value = defineProperty({}, 'value', { enumerable: true, get: function () { serialized = true; } });
  try {
    nativeStructuredClone(value, { transfer: [{}] });
  } catch (error) { /* empty */ }
  return serialized;
});

var FORCED_REPLACEMENT = IS_PURE
  // Cloudflare Workers cannot clone files and accept duplicate buffers in the transfer list.
  // A direct test with a duplicate buffer detaches it and can invalidate a V8 protector.
  || ENVIRONMENT === 'CLOUDFLARE'
  || !nativeRestrictedStructuredClone
  || !checkErrorsCloning(nativeStructuredClone, Error)
  || !checkErrorsCloning(nativeStructuredClone, DOMException)
  || !checkNewErrorsCloningSemantic(nativeStructuredClone);

// Chrome 82+, Safari 14.1+, Deno 1.11+
// Chrome 78-81 implementation swaps `.name` and `.message` of cloned `DOMException`
// Chrome returns `null` if cloned object contains multiple references to one error
// Safari 14.1 implementation doesn't clone some `RegExp` flags, so requires a workaround
// Safari implementation can't clone errors
// Deno 1.2-1.10 implementations too naive
// NodeJS 16.0+ does not have `PerformanceMark` constructor
// NodeJS <17.2 structured cloning implementation from `performance.mark` is too naive
// and can't clone, for example, `RegExp` or some boxed primitives
// https://github.com/nodejs/node/issues/40840
// no one of those implementations supports new (html/5749) error cloning semantic
var structuredCloneFromMark = !nativeStructuredClone && checkBasicSemantic(function (value) {
  return new PerformanceMark(PERFORMANCE_MARK, { detail: value }).detail;
});

nativeRestrictedStructuredClone = nativeRestrictedStructuredClone || structuredCloneFromMark;

// before Deno 2.8.2 ImageData has no toStringTag
// https://github.com/denoland/deno/pull/33777
var getUntaggedImageDataWidth = ENVIRONMENT === 'DENO' && typeof ImageData == 'function'
  && classof(ImageData.prototype) === 'Object' && uncurryThisAccessor(ImageData.prototype, 'width', 'get');

var throwUncloneable = function (type) {
  throw new DOMException('Uncloneable type: ' + type, DATA_CLONE_ERROR);
};

var throwUnpolyfillable = function (type, action) {
  throw new DOMException((action || 'Cloning') + ' of ' + type + ' cannot be properly polyfilled in this engine', DATA_CLONE_ERROR);
};

var tryNativeRestrictedStructuredClone = function (value, type) {
  if (!nativeRestrictedStructuredClone) throwUnpolyfillable(type);
  return nativeRestrictedStructuredClone(value);
};

var createDataTransfer = function () {
  var dataTransfer;
  try {
    dataTransfer = new globalThis.DataTransfer();
  } catch (error) {
    try {
      dataTransfer = new globalThis.ClipboardEvent('').clipboardData;
    } catch (error2) { /* empty */ }
  }
  return dataTransfer && dataTransfer.items && dataTransfer.files ? dataTransfer : null;
};

// look up getters at call time, including those inherited from `%TypedArray%.prototype`
var getBufferGetter = function (prototype, key) {
  while (prototype && !hasOwn(prototype, key)) prototype = getPrototypeOf(prototype);
  return prototype && uncurryThisAccessor(prototype, key, 'get');
};

var getBufferOption = function (prototype, key, buffer) {
  var get = getBufferGetter(prototype, key);
  return get ? get(buffer) : prototype && prototype[key];
};

// ES2027 `DataView#byteLength` returns 0 on out-of-bounds views, while `getUint8` throws `TypeError`
// (and `RangeError`, possibly from another realm, for an in-bounds empty view)
var isOutOfBoundsDataView = function (prototype, view) {
  try {
    call(prototype.getUint8, view, 0);
    return false;
  } catch (error) {
    return !(error && error.name === 'RangeError');
  }
};

// In Safari 7.1 - 9.1 views of a new or sliced ArrayBuffer expose a different wrapper for the same memory.
// Keep both wrappers distinct while sharing a single copy of the bytes.
// https://bugs.webkit.org/show_bug.cgi?id=154982
var INCORRECT_VIEW_BUFFER = FORCED_REPLACEMENT && !fails(function () {
  var buffer = new globalThis.ArrayBuffer(1);
  return new globalThis.DataView(buffer).buffer === buffer;
});

var cloneBuffer = function (value, map, $type) {
  if (mapHas(map, value)) return mapGet(map, value);

  var type = $type || classof(value);
  var clone, source, target, exposed;

  if (type === 'SharedArrayBuffer') {
    if (nativeRestrictedStructuredClone) try {
      clone = nativeRestrictedStructuredClone(value);
    } catch (error) {
      // browsers reject it without cross-origin isolation, the `PerformanceMark` fallback of Deno 1.11 - always
      if (ENVIRONMENT !== 'DENO') throw error;
    }
    // SharedArrayBuffer should use shared memory, we can't polyfill it, so return the original
    if (!clone || classof(clone) !== 'SharedArrayBuffer') clone = value;
  } else {
    // detached buffers throw in `DataView` and `.slice`, but not in every engine
    if (isDetached(value)) {
      var buffers = mapGet(map, TRANSFER_BUFFERS);
      // A listed buffer will throw during transfer, after the rest of the graph has been serialized.
      if (buffers && setHas(buffers, value)) return null;
      throw new DOMException('ArrayBuffer is detached', DATA_CLONE_ERROR);
    }
    var ArrayBuffer = globalThis.ArrayBuffer;
    if (!ArrayBuffer) throwUnpolyfillable(type);
    var prototype = ArrayBuffer.prototype;
    var resizable = getBufferOption(prototype, 'resizable', value);
    if (INCORRECT_VIEW_BUFFER) {
      // cloneView already passes the buffer exposed by a view.
      if ($type) source = new globalThis.DataView(value);
      exposed = source ? source.buffer : value;
      if (exposed !== value && mapHas(map, exposed)) {
        clone = mapGet(map, mapGet(map, exposed));
        if (clone !== exposed && classof(clone) === type) return clone;
        exposed = null;
      }
    }
    // Allocate directly since `ArrayBuffer#slice` can invoke a user-defined @@species constructor.
    var getByteLength = getBufferGetter(prototype, 'byteLength');
    var length = getByteLength ? getByteLength(value) : arrayBufferByteLength(value);
    var options = resizable ? { maxByteLength: getBufferOption(prototype, 'maxByteLength', value) } : undefined;
    clone = new ArrayBuffer(length, options);
    if (length && fails(function () {
      // Avoid per-index descriptors in polyfilled views and missing prototype methods in old NodeJS.
      var Uint8Array = globalThis.Uint8Array;
      if (!Uint8Array || Uint8Array.sham || !Uint8Array.prototype.set) return true;
      // Older V8 allows fixed buffers larger than a single typed array.
      copyBytes(value, clone, length);
    })) {
      // NodeJS < 0.11.4 rejects empty buffers and defines the methods on each `DataView` instance.
      var DataView = globalThis.DataView;
      if (!DataView) throwUnpolyfillable(type);
      if (!source) source = new DataView(value);
      target = new DataView(clone);
      for (var i = 0; i < length; i++) target.setUint8(i, source.getUint8(i));
    }
    if (exposed) {
      var viewBuffer = (target || new globalThis.DataView(clone)).buffer;
      if (exposed !== value) mapSet(map, exposed, viewBuffer);
      else {
        // The view was cloned first. Keep the original wrapper of the copy for a later buffer reference.
        mapSet(map, viewBuffer, clone);
        clone = viewBuffer;
      }
    }
  }

  mapSet(map, value, clone);

  return clone;
};

var cloneView = function (value, type, map) {
  var C = globalThis[type];
  // in some old engines like Safari 9, typeof C is 'object'
  // on Uint8ClampedArray or some other constructors
  if (!isObject(C)) throwUnpolyfillable(type);
  var prototype = C.prototype;
  var isDataView = type === 'DataView';
  var getViewProperty = function (key) {
    var get = getBufferGetter(prototype, key);
    if (get) return get(value);
    if (isDataView && hasOwn(value, key) && prototype && key in prototype) {
      // Rhino < 1.8 defines data properties on both the view and its prototype.
      // In FF15 an own property shadows the native field and prototype descriptor lookup throws.
      // https://bugzilla.mozilla.org/show_bug.cgi?id=734215
      var descriptor = getOwnPropertyDescriptor(value, key);
      if (!hasOwn(descriptor, 'value') || fails(function () {
        return !hasOwn(getOwnPropertyDescriptor(prototype, key), 'value');
      })) throwUnpolyfillable(type);
      return descriptor.value;
    }
    // these are own properties on `DataView` instances in IE10 and on typed arrays in IE10-11
    return value[key];
  };
  var buffer = getViewProperty('buffer');
  // Old WebKit can return null for the buffer of a detached view.
  // Validate the view even if its buffer has already been cloned.
  if (!buffer || isDetached(buffer)) throw new DOMException('ArrayBuffer is detached', DATA_CLONE_ERROR);
  var bufferType = classof(buffer);
  var isShared = bufferType === 'SharedArrayBuffer';
  var resizable = getBufferOption(getBuiltIn(bufferType, 'prototype'), isShared ? 'growable' : 'resizable', buffer);
  var size = isDataView ? 'byteLength' : 'length';
  var offset, length, cloned, clonedBuffer, byteLength, shared, sharedClone;

  if (nativeRestrictedStructuredClone && resizable) {
    // native cloning validates the view and preserves its length-tracking mode
    cloned = nativeRestrictedStructuredClone(value);
    clonedBuffer = cloned.buffer;
    // older WebKit clones a growable `SharedArrayBuffer` as a resizable `ArrayBuffer` with separate storage
    // https://bugs.webkit.org/show_bug.cgi?id=312016
    sharedClone = isShared && clonedBuffer.growable;
    if (sharedClone) {
      shared = mapGet(map, SHARED_OBJECTS);
      if (!shared) mapSet(map, SHARED_OBJECTS, shared = []);
      push(shared, value);
      push(shared, buffer);
    }
    if ((!isShared || sharedClone) && !mapHas(map, buffer)) {
      mapSet(map, buffer, clonedBuffer);
      return cloned;
    }
    if (sharedClone) return cloned;
    offset = cloned.byteOffset;
    length = cloned[size];
    // probe a temporary copy, never the source or the buffer shared by cloned views
    // nonempty fixed views become out of bounds; empty tracking views grow by one element
    // a copy that cannot be resized hides the mode, like without native cloning the view becomes fixed-length
    byteLength = offset + (length ? 0 : C.BYTES_PER_ELEMENT || 1);
    if (clonedBuffer.resizable && byteLength <= clonedBuffer.maxByteLength) {
      call(getBuiltInPrototypeMethod('ArrayBuffer', 'resize'), clonedBuffer, byteLength);
      if (!fails(function () {
        // polyfilled typed array methods may accept out-of-bounds views
        if (isDataView) {
          if (isOutOfBoundsDataView(prototype, cloned)) return true;
        } else nativeRestrictedStructuredClone(cloned);
        return cloned.byteLength === 0 && length === 0;
      })) length = undefined;
    }
  } else {
    // like native cloning, reject out-of-bounds views: the probe above relies on it when pure core-js uses this polyfill
    // out-of-bounds data views throw `TypeError` on `getUint8`, out-of-bounds typed arrays - on copying
    if (!isShared && resizable && fails(function () {
      if (isDataView) return isOutOfBoundsDataView(prototype, value);
      // eslint-disable-next-line no-new -- thrower
      new C(value);
    })) throw new DOMException(type + ' is out of bounds', DATA_CLONE_ERROR);
    // without native cloning, length-tracking views are cloned as fixed-length views
    offset = getViewProperty('byteOffset');
    length = getViewProperty(size);
  }

  return new C(cloneBuffer(buffer, map), offset, length);
};

// Both flavors can receive native collections and core-js-pure wrappers.
// Read their entries without looking up `forEach` on the input.
var getCollectionForEach = function (type, prototype) {
  var forEach = uncurryThis(prototype.forEach);
  var nativeForEach = IS_PURE && uncurryThis(getBuiltInPrototypeMethod(type, 'forEach'));
  return function (value, callback) {
    var state = InternalStateModule.get(value);
    var collection = state.type === type && state.collection || value;
    if (nativeForEach && !isPrototypeOf(prototype, collection)) nativeForEach(collection, callback);
    else forEach(collection, callback);
  };
};

var mapForEach = getCollectionForEach('Map', MapHelpers.proto);
var setForEach = getCollectionForEach('Set', SetHelpers.proto);

var structuredCloneInternal = function (value, map) {
  if (isSymbol(value)) throwUncloneable('Symbol');
  if (!isObject(value)) return value;
  // effectively preserves circular references
  if (mapHas(map, value)) return mapGet(map, value);

  var type = classof(value);
  var C, name, cloned, dataTransfer, i, length, keys, key, entries;

  if (getUntaggedImageDataWidth && type === 'Object') try {
    if (value instanceof ImageData) {
      getUntaggedImageDataWidth(value);
      type = 'ImageData';
    }
  } catch (error) { /* empty */ }

  switch (type) {
    case 'WeakMap':
    case 'WeakSet':
    case 'MessagePort':
    case 'URL':
    case 'URLSearchParams':
      throwUncloneable(type);
      break;
    case 'Array':
      cloned = Array(lengthOfArrayLike(value));
      break;
    case 'Object':
      // raw JSON objects have no tag, so they reach this branch, but their `[[IsRawJSON]]` internal slot makes them
      // not serializable
      if (isRawJSON(value)) throwUncloneable('RawJSON');
      // the global object has `[object Object]` tag in Bun, NodeJS `vm` contexts, IE8- and Safari <= 4
      // eslint-disable-next-line eqeqeq -- IE7-8 `window` and `self` / `globalThis` proxies differ under `===`
      if (value == globalThis) throwUncloneable('global');
      cloned = {};
      break;
    case 'Map':
      cloned = new Map();
      break;
    case 'Set':
      cloned = new Set();
      break;
    case 'RegExp':
      // in this block because of a Safari 14.1 bug
      // old FF does not clone regexes passed to the constructor, so get the source and flags directly
      cloned = new RegExp(getRegExpSource(value), getRegExpFlags(value));
      break;
    case 'Error':
      name = value.name;
      switch (name) {
        case 'AggregateError':
          cloned = new (getBuiltIn(name))([]);
          break;
        case 'EvalError':
        case 'RangeError':
        case 'ReferenceError':
        case 'SuppressedError':
        case 'SyntaxError':
        case 'TypeError':
        case 'URIError':
          cloned = new (getBuiltIn(name))();
          break;
        case 'CompileError':
        case 'LinkError':
        case 'RuntimeError':
          cloned = new (getBuiltIn('WebAssembly', name))();
          break;
        default:
          cloned = new Error();
      }
      break;
    case 'DOMException':
      cloned = new DOMException(value.message, value.name);
      break;
    case 'ArrayBuffer':
    case 'SharedArrayBuffer':
      cloned = cloneBuffer(value, map, type);
      break;
    case 'DataView':
    case 'Int8Array':
    case 'Uint8Array':
    case 'Uint8ClampedArray':
    case 'Int16Array':
    case 'Uint16Array':
    case 'Int32Array':
    case 'Uint32Array':
    case 'Float16Array':
    case 'Float32Array':
    case 'Float64Array':
    case 'BigInt64Array':
    case 'BigUint64Array':
      cloned = cloneView(value, type, map);
      break;
    case 'DOMPoint':
    case 'DOMPointReadOnly':
      try {
        // in Deno 2.8-2.9 native cloning returns plain objects for DOM points
        // https://github.com/denoland/deno/issues/37106
        C = globalThis[type];
        var point = C.prototype.toJSON ? call(C.prototype.toJSON, value) : value;
        cloned = C.fromPoint
          ? C.fromPoint(point)
          : new C(point.x, point.y, point.z, point.w);
      } catch (error) {
        cloned = tryNativeRestrictedStructuredClone(value, type);
      } break;
    case 'DOMQuad':
      try {
        cloned = new DOMQuad(
          structuredCloneInternal(value.p1, map),
          structuredCloneInternal(value.p2, map),
          structuredCloneInternal(value.p3, map),
          structuredCloneInternal(value.p4, map)
        );
      } catch (error) {
        cloned = tryNativeRestrictedStructuredClone(value, type);
      }
      break;
    case 'File':
      if (nativeRestrictedStructuredClone) try {
        cloned = nativeRestrictedStructuredClone(value);
        // NodeJS 20.0.0 bug, https://github.com/nodejs/node/issues/47612
        if (classof(cloned) !== type) cloned = undefined;
      } catch (error) { /* empty */ }
      if (!cloned) try {
        cloned = new File([value], value.name, value);
      } catch (error) { /* empty */ }
      if (!cloned) throwUnpolyfillable(type);
      break;
    case 'FileList':
      // Ladybird `DataTransfer#files` resets `File#lastModified` to the current time
      // https://github.com/LadybirdBrowser/ladybird/issues/16837
      if (nativeRestrictedStructuredClone) try {
        cloned = nativeRestrictedStructuredClone(value);
        if (classof(cloned) === type) break;
      } catch (error) {
        cloned = undefined;
      }
      dataTransfer = createDataTransfer();
      if (dataTransfer) {
        for (i = 0, length = lengthOfArrayLike(value); i < length; i++) {
          dataTransfer.items.add(structuredCloneInternal(value[i], map));
        }
        cloned = dataTransfer.files;
      } else if (!cloned) throwUnpolyfillable(type);
      break;
    case 'ImageData':
      // detached pixel data must throw before the native fallback
      var data = structuredCloneInternal(value.data, map);
      // in Safari 9 ImageData is a constructor, but typeof ImageData is 'object'
      try {
        // the source supplies both colorSpace and pixelFormat
        cloned = new ImageData(data, value.width, value.height, value);
      } catch (error) {
        cloned = tryNativeRestrictedStructuredClone(value, type);
      } break;
    default:
      // native cloning sees objects with polyfilled internal slots as ordinary objects
      if (nativeRestrictedStructuredClone && !(InternalStateModule.has(value) && InternalStateModule.get(value).type)) {
        cloned = nativeRestrictedStructuredClone(value);
      } else switch (type) {
        case 'BigInt':
          // can be a 3rd party polyfill
          cloned = Object(value.valueOf());
          break;
        case 'Boolean':
          cloned = Object(thisBooleanValue(value));
          break;
        case 'Number':
          cloned = Object(thisNumberValue(value));
          break;
        case 'String':
          cloned = Object(thisStringValue(value));
          break;
        case 'Date':
          cloned = new Date(thisTimeValue(value));
          break;
        case 'Blob':
          try {
            cloned = value.slice(0, value.size, value.type);
          } catch (error) {
            throwUnpolyfillable(type);
          } break;
        case 'DOMRect':
        case 'DOMRectReadOnly':
          C = globalThis[type];
          try {
            cloned = C.fromRect
              ? C.fromRect(value)
              : new C(value.x, value.y, value.width, value.height);
          } catch (error) {
            throwUnpolyfillable(type);
          } break;
        case 'DOMMatrix':
        case 'DOMMatrixReadOnly':
          C = globalThis[type];
          try {
            cloned = C.fromMatrix
              ? C.fromMatrix(value)
              : new C(value);
          } catch (error) {
            throwUnpolyfillable(type);
          } break;
        case 'AudioData':
        case 'VideoFrame':
          if (!isCallable(value.clone)) throwUnpolyfillable(type);
          try {
            cloned = value.clone();
          } catch (error) {
            throwUncloneable(type);
          } break;
        case 'CropTarget':
        case 'CryptoKey':
        case 'FileSystemDirectoryHandle':
        case 'FileSystemFileHandle':
        case 'FileSystemHandle':
        case 'GPUCompilationInfo':
        case 'GPUCompilationMessage':
        case 'ImageBitmap':
        case 'RTCCertificate':
        case 'WebAssembly.Module':
          throwUnpolyfillable(type);
          // break omitted
        default:
          throwUncloneable(type);
      }
  }

  mapSet(map, value, cloned);

  switch (type) {
    case 'Array':
    case 'Object':
      keys = objectKeys(value);
      for (i = 0, length = lengthOfArrayLike(keys); i < length; i++) {
        key = keys[i];
        if (hasOwn(value, key)) createProperty(cloned, key, structuredCloneInternal(value[key], map));
      } break;
    case 'Map':
      entries = [];
      mapForEach(value, function (v, k) {
        push(entries, [k, v]);
      });
      for (i = 0; i < entries.length; i++) {
        mapSet(cloned, structuredCloneInternal(entries[i][0], map), structuredCloneInternal(entries[i][1], map));
      } break;
    case 'Set':
      entries = [];
      setForEach(value, function (v) {
        push(entries, v);
      });
      for (i = 0; i < entries.length; i++) {
        setAdd(cloned, structuredCloneInternal(entries[i], map));
      } break;
    case 'Error':
      // in old FF, an own property check is needed to resolve a lazy Error#message
      hasOwn(value, 'message');
      createNonEnumerableProperty(cloned, 'message', structuredCloneInternal(value.message, map));
      if (hasOwn(value, 'cause')) {
        createNonEnumerableProperty(cloned, 'cause', structuredCloneInternal(value.cause, map));
      }
      if (name === 'AggregateError') {
        cloned.errors = structuredCloneInternal(value.errors, map);
      } else if (name === 'SuppressedError') {
        cloned.error = structuredCloneInternal(value.error, map);
        cloned.suppressed = structuredCloneInternal(value.suppressed, map);
      } // break omitted
    case 'DOMException':
      if (ERROR_STACK_INSTALLABLE) {
        createNonEnumerableProperty(cloned, 'stack', structuredCloneInternal(value.stack, map));
      }
  }

  return cloned;
};

// only references in our completed clones are updated; source getters are not revisited
var replaceReferences = function (map, replacements, clone) {
  var replace = function (value) {
    return mapHas(replacements, value) ? mapGet(replacements, value) : value;
  };
  mapIterate(map, function (cloned, original) {
    if (original === SHARED_OBJECTS || original === TRANSFER_BUFFERS) return;
    var type = classof(cloned);
    var entries, keys, key, value, j;
    if (type === 'Map') {
      entries = [];
      mapIterate(cloned, function (v, k) {
        push(entries, [replace(k), replace(v)]);
        mapRemove(cloned, k);
      });
      for (j = 0; j < entries.length; j++) mapSet(cloned, entries[j][0], entries[j][1]);
    } else if (type === 'Set') {
      entries = [];
      setIterate(cloned, function (v) {
        push(entries, replace(v));
        setRemove(cloned, v);
      });
      for (j = 0; j < entries.length; j++) setAdd(cloned, entries[j]);
    } else {
      if (type === 'Array' || type === 'Object') keys = objectKeys(cloned);
      else if (type === 'Error' || type === 'DOMException') keys = ['message', 'cause', 'errors', 'error', 'suppressed', 'stack'];
      if (keys) for (j = 0; j < keys.length; j++) {
        key = keys[j];
        if (hasOwn(cloned, key)) {
          value = cloned[key];
          if (mapHas(replacements, value)) cloned[key] = mapGet(replacements, value);
        }
      }
    }
  });
  return replace(clone);
};

// shared memory has no byte snapshot to take before visiting later properties
var resolveSharedClones = function (map, replacements) {
  var shared = mapGet(map, SHARED_OBJECTS);
  var copies = nativeRestrictedStructuredClone(shared);
  for (var i = 0; i < copies.length; i++) mapSet(replacements, mapGet(map, shared[i]), copies[i]);
};

var prepareTransfer = function (rawTransfer, map) {
  if (!isObject(rawTransfer)) throw new TypeError('Transfer option cannot be converted to a sequence');

  var transfer = [];

  // Web IDL sequence conversion leaves the iterator open if an element cannot be converted.
  iterateSimple(getIteratorRecord(rawTransfer), function (value) {
    push(transfer, anObject(value));
  });

  var i = 0;
  var length = lengthOfArrayLike(transfer);
  var buffers = new Set();
  var nativeTransfer = [];
  var hasObjects = false;
  var value, type, isMedia;

  while (i < length) {
    value = transfer[i++];
    type = classof(value);

    if (type === 'ArrayBuffer' ? setHas(buffers, value) : mapHas(map, value)) {
      throw new DOMException('Duplicate transferable', DATA_CLONE_ERROR);
    }

    if (type === 'ArrayBuffer') {
      if (!(detachTransferable && detachTransferable.isSupported()) && !isCallable(getBuiltInPrototypeMethod('ArrayBuffer', 'transfer'))) {
        throwUnpolyfillable(type, TRANSFERRING);
      }
      setAdd(buffers, value);
      // Keep attached host buffers in mixed-list validation, e.g. Node's untransferable buffer pool.
      if (PROPER_TRANSFER_VALIDATION && length > 1 && !isDetached(value)) push(nativeTransfer, value);
      continue;
    }

    // Native buffer transfer does not imply support for AudioData / VideoFrame transfer.
    isMedia = type === 'AudioData' || type === 'VideoFrame';
    // Deno validates transferables after serialization; WebKit does so for shared buffers.
    if (isMedia || !PROPER_TRANSFER_VALIDATION || type === 'SharedArrayBuffer') switch (type) {
      case 'ImageBitmap':
        if (NATIVE_TRANSFER) break;
        if (!isConstructor(globalThis.OffscreenCanvas)) throwUnpolyfillable(type, TRANSFERRING);
        break;
      case 'AudioData':
      case 'VideoFrame':
        if (!isCallable(value.clone) || !isCallable(value.close)) throwUnpolyfillable(type, TRANSFERRING);
        break;
      case 'MediaSourceHandle':
      case 'MessagePort':
      case 'MIDIAccess':
      case 'OffscreenCanvas':
      case 'ReadableStream':
      case 'RTCDataChannel':
      case 'TransformStream':
      case 'WebTransportReceiveStream':
      case 'WebTransportSendStream':
      case 'WritableStream':
        if (NATIVE_TRANSFER) break;
        throwUnpolyfillable(type, TRANSFERRING);
        // break omitted
      default:
        throw new DOMException('This object cannot be transferred: ' + type, DATA_CLONE_ERROR);
    }

    if (PROPER_TRANSFER_VALIDATION && !isMedia) push(nativeTransfer, value);
    hasObjects = true;
    mapSet(map, value, { type: type });
  }

  if (hasObjects && nativeTransfer.length) {
    try {
      nativeStructuredClone(transferCheck, { transfer: nativeTransfer });
    } catch (error) {
      if (error !== transferCheck) throw error;
    }
  }

  return { list: transfer, buffers: buffers, hasObjects: hasObjects };
};

// Keep the transfer-list order, including buffers, if a later transfer fails.
var performTransfer = function (transfer, map, replacements) {
  var list = transfer.list;
  var value, placeholder, type, transferred, C, canvas, context;
  for (var i = 0; i < list.length; i++) {
    value = list[i];
    if (setHas(transfer.buffers, value)) {
      detachBuffer(value);
      continue;
    }
    placeholder = mapGet(map, value);
    type = placeholder.type;
    transferred = undefined;
    if (NATIVE_TRANSFER && type !== 'AudioData' && type !== 'VideoFrame') {
      transferred = nativeStructuredClone(value, { transfer: [value] });
    } else {
      switch (type) {
        case 'ImageBitmap':
          C = globalThis.OffscreenCanvas;
          try {
            canvas = new C(value.width, value.height);
            context = canvas.getContext('bitmaprenderer');
            context.transferFromImageBitmap(value);
            transferred = canvas.transferToImageBitmap();
          } catch (error) { /* empty */ }
          break;
        case 'AudioData':
        case 'VideoFrame':
          try {
            transferred = value.clone();
            value.close();
          } catch (error) { /* empty */ }
      }
    }
    if (transferred === undefined) throw new DOMException('This object cannot be transferred: ' + type, DATA_CLONE_ERROR);
    mapSet(replacements, placeholder, transferred);
  }
};

var detachBuffer = function (buffer) {
  if (isDetached(buffer)) throw new DOMException('ArrayBuffer is detached', DATA_CLONE_ERROR);
  if (detachTransferable && detachTransferable.isSupported()) {
    detachTransferable(buffer);
  } else {
    var transfer = getBuiltInPrototypeMethod('ArrayBuffer', 'transfer');
    if (!isCallable(transfer)) throwUnpolyfillable('ArrayBuffer', TRANSFERRING);
    call(transfer, buffer);
  }
  if (!isDetached(buffer)) throw new TypeError('ArrayBuffer is not detachable');
};

// `structuredClone` method
// https://html.spec.whatwg.org/multipage/structured-data.html#dom-structuredclone
$({ global: true, enumerable: true, sham: !PROPER_TRANSFER, forced: FORCED_REPLACEMENT }, {
  structuredClone: function structuredClone(value /* , { transfer } */) {
    var options = validateArgumentsLength(arguments.length, 1) > 1 && !isNullOrUndefined(arguments[1]) ? anObject(arguments[1]) : undefined;
    var transfer = options ? options.transfer : undefined;
    var map = isObject(value) ? new Map() : undefined;
    var transfers, replacements;

    if (transfer !== undefined) {
      if (!map) map = new Map();
      transfers = prepareTransfer(transfer, map);
      mapSet(map, TRANSFER_BUFFERS, transfers.buffers);
    }

    var clone = structuredCloneInternal(value, map);
    if (map && mapHas(map, SHARED_OBJECTS)) {
      replacements = new Map();
      resolveSharedClones(map, replacements);
    }

    // Transfer after cloning so views of transferred buffers can be cloned.
    // https://github.com/zloirock/core-js/issues/1265
    if (transfers) {
      if (transfers.hasObjects && !replacements) replacements = new Map();
      performTransfer(transfers, map, replacements);
    }

    return replacements ? replaceReferences(map, replacements, clone) : clone;
  }
});
