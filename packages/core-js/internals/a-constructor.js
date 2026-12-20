'use strict';
var isConstructor = require('../internals/is-constructor');

var $TypeError = TypeError;

// `Assert: IsConstructor(argument) is true`
module.exports = function (argument) {
  if (isConstructor(argument)) return argument;
  throw new $TypeError('Expected a constructor');
};
