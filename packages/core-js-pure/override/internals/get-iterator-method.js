'use strict';
var isCallable = require('../internals/is-callable');
var getInternalIterator = require('../internals/get-internal-iterator');
var wellKnownSymbol = require('../internals/well-known-symbol');
var USE_SYMBOL_AS_UID = require('../internals/use-symbol-as-uid');

var ITERATOR = wellKnownSymbol('iterator');

module.exports = function (it) {
  var method = it[ITERATOR];
  if (method || isCallable(method)) return method;
  method = getInternalIterator(it);
  if (USE_SYMBOL_AS_UID || method !== undefined) return method;
  method = it['@@iterator'];
  return method || isCallable(method) ? method : undefined;
};
