'use strict';
var classof = require('../internals/classof');

var $TypeError = TypeError;

module.exports = function (argument) {
  // @dependency: es.data-view.to-string-tag
  if (classof(argument) === 'DataView') return argument;
  throw new $TypeError('Argument is not a DataView');
};
