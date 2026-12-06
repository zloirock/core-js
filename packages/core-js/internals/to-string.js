'use strict';
var isSymbol = require('../internals/is-symbol');

var $String = String;
var $TypeError = TypeError;

module.exports = function (argument) {
  if (typeof argument == 'string') return argument;
  if (isSymbol(argument)) throw new $TypeError('Cannot convert a Symbol value to a string');
  return $String(argument);
};
