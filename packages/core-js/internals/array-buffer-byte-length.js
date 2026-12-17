'use strict';
var globalThis = require('../internals/global-this');
var getNativePrototype = require('../internals/array-buffer-native-prototype');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var getInternalState = require('../internals/internal-state').get;
var classof = require('../internals/classof-raw');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var USE_SYMBOL_AS_UID = require('../internals/use-symbol-as-uid');

var ArrayBuffer = globalThis.ArrayBuffer;
var DataView = globalThis.DataView;
var TypeError = globalThis.TypeError;
var POLYFILLED_ARRAY_BUFFER = !ArrayBuffer || getInternalState(new ArrayBuffer(0)).type === 'ArrayBuffer';
var byteLength = !POLYFILLED_ARRAY_BUFFER && uncurryThisAccessor(ArrayBuffer.prototype, 'byteLength', 'get');

// Safari 10 supports native @@toStringTag but has no byteLength getter.
// A previous copy of core-js can emulate tags in old NodeJS, where DataView rejects empty buffers.
var CHECK_WITH_VIEW = !POLYFILLED_ARRAY_BUFFER && USE_SYMBOL_AS_UID && DataView && !('byteLength' in ArrayBuffer.prototype);

// Includes
// - Perform ? RequireInternalSlot(O, [[ArrayBufferData]]).
// - If IsSharedArrayBuffer(O) is true, throw a TypeError exception.
module.exports = function (O) {
  // native buffers can outlive a full constructor replacement
  var state = getInternalState(O);
  if (state.type === 'ArrayBuffer') return state.byteLength;
  if (byteLength) return byteLength(O);
  var prototype = POLYFILLED_ARRAY_BUFFER && getNativePrototype(O);
  var getByteLength = prototype && uncurryThisAccessor(prototype, 'byteLength', 'get');
  if (getByteLength) return getByteLength(O);
  // A subclass can override the tag. DataView checks the internal slot but also accepts shared buffers.
  if (!(CHECK_WITH_VIEW && isPrototypeOf(ArrayBuffer.prototype, O)) && classof(O) !== 'ArrayBuffer') {
    throw new TypeError('ArrayBuffer expected');
  }
  if (CHECK_WITH_VIEW) return new DataView(O).byteLength;
  var descriptor = getOwnPropertyDescriptor(O, 'byteLength');
  if (POLYFILLED_ARRAY_BUFFER) {
    // IE10-11 and old Firefox expose byteLength as a non-configurable own data property.
    if (!descriptor || descriptor.configurable || !('value' in descriptor)) throw new TypeError('ArrayBuffer expected');
    return descriptor.value;
  }
  // Rhino 1.7.13-1.7.15.1 allow replacing the non-configurable own `byteLength` with an accessor.
  if (DataView && descriptor && !('value' in descriptor)) return new DataView(O).byteLength;
  return O.byteLength;
};
