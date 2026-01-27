// @types: proposals/array-includes
'use strict';
var $ = require('../internals/export');
var $includes = require('../internals/array-includes').includes;
var fails = require('../internals/fails');
var addToUnscopables = require('../internals/add-to-unscopables');

var FORCED = fails(function () {
  // FF99-101 bug
  // eslint-disable-next-line no-useless-call -- keep SWC from rewriting `Array(1)` to `[,]`, which hides the Firefox bug
  return !Array.call(null, 1).includes()
    // Safari 26.4- bug
    // eslint-disable-next-line no-sparse-arrays, es/no-array-prototype-includes -- detection
    || [, 1].includes(undefined, 1)
    // Third-party shims (e.g. `array-includes`) convert `fromIndex` on an empty array
    // eslint-disable-next-line no-throw-literal, es/no-array-prototype-includes, unicorn/no-unnecessary-boolean-comparison -- expect false
    || [].includes(0, { valueOf: function () { throw 1; } }) !== false;
});

// `Array.prototype.includes` method
// https://tc39.es/ecma262/#sec-array.prototype.includes
$({ target: 'Array', proto: true, forced: FORCED }, {
  includes: function includes(el /* , fromIndex = 0 */) {
    return $includes(this, el, arguments.length > 1 ? arguments[1] : undefined);
  },
});

// https://tc39.es/ecma262/#sec-array.prototype-%symbol.unscopables%
addToUnscopables('includes');
