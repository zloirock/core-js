'use strict';
var isCallable = require('../internals/is-callable');

var $TypeError = TypeError;

// `Assert: IsCallable(argument) is true`
module.exports = function (argument) {
  if (isCallable(argument)) return argument;
  throw new $TypeError('Expected a function');
};
