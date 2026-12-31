'use strict';
var isCallable = require('../internals/is-callable');
var classof = require('../internals/classof-raw');
var wellKnownSymbol = require('../internals/well-known-symbol');
var USE_SYMBOL_AS_UID = require('../internals/use-symbol-as-uid');

var ITERATOR = wellKnownSymbol('iterator');
var ArrayPrototype = Array.prototype;

module.exports = function (it) {
  var method = it[ITERATOR];
  if (!USE_SYMBOL_AS_UID && !method && !isCallable(method)) method = it['@@iterator'];
  return method || isCallable(method) ? method : (classof(it) === 'Arguments' ? ArrayPrototype[ITERATOR] : undefined);
};
