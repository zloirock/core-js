'use strict';
var toObject = require('../internals/to-object');
var IndexedObject = require('../internals/indexed-object');
var requireObjectCoercible = require('../internals/require-object-coercible');

// Reuse ToObject unless string indices need the legacy fallback.
// IndexedObject itself must still accept nullish sources in Object.assign.
module.exports = IndexedObject === Object ? toObject : function (it) {
  return IndexedObject(requireObjectCoercible(it));
};
