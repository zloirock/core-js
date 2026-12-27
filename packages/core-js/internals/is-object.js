'use strict';
var isCallable = require('../internals/is-callable');

// eslint-disable-next-line unicorn/consistent-function-style -- Babel reads the typeof directive on declarations
function isObject(it) {
  '@babel/helpers - typeof';
  // In Rhino, an explicit undefined receiver can have typeof 'object'.
  return typeof it == 'object' && it !== undefined ? it !== null : isCallable(it);
}

module.exports = isObject;
