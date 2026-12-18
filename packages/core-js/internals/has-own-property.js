'use strict';
var uncurryThis = require('../internals/function-uncurry-this');
var requireObjectCoercible = require('../internals/require-object-coercible');

// Rhino 1.7.15-1.9.3 `Object.hasOwn` rejects primitives.
// Use `hasOwnProperty` to avoid feature detection in this widely used helper.
var hasOwnProperty = uncurryThis({}.hasOwnProperty);

// `HasOwnProperty` abstract operation
// https://tc39.es/ecma262/#sec-hasownproperty
module.exports = function hasOwn(it, key) {
  // `hasOwnProperty` boxes primitives but can convert the key before checking `this`.
  return hasOwnProperty(requireObjectCoercible(it), key);
};
