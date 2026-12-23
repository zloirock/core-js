'use strict';
var getMethod = require('../internals/regexp-get-method');
var wellKnownSymbol = require('../internals/well-known-symbol');

var REPLACE = wellKnownSymbol('replace');

// The override in `core-js-pure` works around bugs of the native regexp replacement.
module.exports = function (it) {
  return getMethod(it, REPLACE);
};
