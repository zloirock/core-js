'use strict';
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var classof = require('../internals/classof-raw');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var USE_SYMBOL_AS_UID = require('../internals/use-symbol-as-uid');

var ArrayBufferPrototype = ArrayBuffer.prototype;
var $DataView = DataView;
var $TypeError = TypeError;
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;

// Safari 10 supports native @@toStringTag but has no byteLength getter.
var CHECK_WITH_VIEW = USE_SYMBOL_AS_UID && !('byteLength' in ArrayBufferPrototype);

// Includes
// - Perform ? RequireInternalSlot(O, [[ArrayBufferData]]).
// - If IsSharedArrayBuffer(O) is true, throw a TypeError exception.
module.exports = uncurryThisAccessor(ArrayBufferPrototype, 'byteLength', 'get') || function (O) {
  // A subclass can override the tag. DataView checks the internal slot but also accepts shared buffers.
  if (!(CHECK_WITH_VIEW && isPrototypeOf(ArrayBufferPrototype, O)) && classof(O) !== 'ArrayBuffer') {
    throw new $TypeError('ArrayBuffer expected');
  }
  if (CHECK_WITH_VIEW) return new $DataView(O).byteLength;
  // Rhino 1.7.13-1.7.15.1 allow replacing the non-configurable own `byteLength` with an accessor.
  var descriptor = getOwnPropertyDescriptor(O, 'byteLength');
  if (descriptor && !('value' in descriptor)) return new $DataView(O).byteLength;
  return O.byteLength;
};
