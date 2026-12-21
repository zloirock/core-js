'use strict';
var $ = require('../internals/export');
var copyWithin = require('../internals/array-copy-within');
var addToUnscopables = require('../internals/add-to-unscopables');

// `Array.prototype.copyWithin` method
// https://tc39.es/ecma262/#sec-array.prototype.copywithin
// eslint-disable-next-line es/no-array-prototype-copywithin -- safe
$({ target: 'Array', proto: true, forced: [].copyWithin !== copyWithin }, {
  copyWithin: copyWithin
});

// https://tc39.es/ecma262/#sec-array.prototype-%symbol.unscopables%
addToUnscopables('copyWithin');
