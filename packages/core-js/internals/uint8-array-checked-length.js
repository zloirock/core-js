'use strict';
var globalThis = require('../internals/global-this');
var getPrototypeOf = require('../internals/object-get-prototype-of');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var notDetached = require('../internals/array-buffer-not-detached');

var Uint8Array = globalThis.Uint8Array;
var prototype = Uint8Array && Uint8Array.prototype;
var getLength = prototype && (uncurryThisAccessor(getPrototypeOf(prototype), 'length', 'get')
  || uncurryThisAccessor(prototype, 'length', 'get'));

// Read the length after processing options, which can detach or resize the buffer.
module.exports = function (view) {
  if (!getLength) {
    notDetached(view.buffer);
    return view.length;
  }
  var length = getLength(view);
  if (!length) notDetached(view.buffer);
  return length;
};
