'use strict';
var getMethod = require('../internals/get-method');
var isNullOrUndefined = require('../internals/is-null-or-undefined');
var getInternalIterator = require('../internals/get-internal-iterator');
var wellKnownSymbol = require('../internals/well-known-symbol');
var USE_SYMBOL_AS_UID = require('../internals/use-symbol-as-uid');

var ITERATOR = wellKnownSymbol('iterator');

module.exports = function (it) {
  if (!isNullOrUndefined(it)) {
    var method = getMethod(it, ITERATOR);
    if (method === undefined) method = getInternalIterator(it);
    return !USE_SYMBOL_AS_UID && method === undefined ? getMethod(it, '@@iterator') : method;
  }
};
