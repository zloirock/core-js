'use strict';
var fails = require('../internals/fails');
var hasOwn = require('../internals/has-own-property');

var $TypeError = TypeError;

// Safari <= 5.1 fails to delete a missing array index: `false` or a TypeError in strict mode
var MISSING_INDEX_BUG = fails(function () { return !delete [][0]; });

var deleteProperty = function (O, P) {
  return MISSING_INDEX_BUG && !hasOwn(O, P) || delete O[P];
};

module.exports = function (O, P) {
  if (!deleteProperty(O, P)) throw new $TypeError('Cannot delete property');
};

module.exports.deleteProperty = deleteProperty;
