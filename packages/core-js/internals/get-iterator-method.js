'use strict';
var isCallable = require('../internals/is-callable');
// TODO: use `classof-raw` in `core-js@4`
var classof = require('../internals/classof');
var wellKnownSymbol = require('../internals/well-known-symbol');

var ITERATOR = wellKnownSymbol('iterator');
var ArrayPrototype = Array.prototype;

module.exports = function (it) {
  var method = it[ITERATOR];
  if (method || isCallable(method)) return method;
  method = it['@@iterator'];
  return method || isCallable(method) ? method : (classof(it) === 'Arguments' ? ArrayPrototype[ITERATOR] : undefined);
};
