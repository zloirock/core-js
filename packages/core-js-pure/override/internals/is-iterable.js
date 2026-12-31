'use strict';
var getInternalIterator = require('../internals/get-internal-iterator');
var wellKnownSymbol = require('../internals/well-known-symbol');
var USE_SYMBOL_AS_UID = require('../internals/use-symbol-as-uid');

var ITERATOR = wellKnownSymbol('iterator');

module.exports = function (it) {
  return it[ITERATOR] !== undefined || !!getInternalIterator(it) || (!USE_SYMBOL_AS_UID && it['@@iterator'] !== undefined);
};
