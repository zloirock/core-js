'use strict';
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var notDetached = require('../internals/array-buffer-not-detached');

var getPrototypeOf = Object.getPrototypeOf;
var prototype = Uint8Array.prototype;
var getLength = uncurryThisAccessor(getPrototypeOf(prototype), 'length', 'get')
  || uncurryThisAccessor(prototype, 'length', 'get');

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
