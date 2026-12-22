'use strict';
// TODO: use `classof-raw` in `core-js@4`
var classof = require('../internals/classof');
var wellKnownSymbol = require('../internals/well-known-symbol');

var ITERATOR = wellKnownSymbol('iterator');

module.exports = function (it) {
  return it[ITERATOR] !== undefined
    || it['@@iterator'] !== undefined
    || classof(it) === 'Arguments';
};
