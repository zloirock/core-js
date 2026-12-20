'use strict';
var $ = require('../internals/export');
var uncurryThis = require('../internals/function-uncurry-this');
var $includes = require('../internals/array-includes').includes;
var fails = require('../internals/fails');
var addToUnscopables = require('../internals/add-to-unscopables');

var INCORRECT_HOLES_OR_FROM_INDEX = fails(function () {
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

// Hermes < 0.13 compares NaN bits, https://github.com/meta/hermes/pull/1329
// the probe uses values created at runtime: minifiers fold `-NaN`, and SWC turns `NaN` into `0 / 0`, which is a negative NaN on x86
var BUGGY_NAN = !INCORRECT_HOLES_OR_FROM_INDEX && fails(function () {
  // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
  var nan = parseFloat('x');
  // eslint-disable-next-line es/no-array-prototype-includes -- detection
  return ![nan].includes(-nan);
});

// the native method stays in use for other values
// eslint-disable-next-line es/no-array-prototype-includes -- safe
var nativeIncludes = BUGGY_NAN && uncurryThis([].includes);

// `Array.prototype.includes` method
// https://tc39.es/ecma262/#sec-array.prototype.includes
$({ target: 'Array', proto: true, forced: INCORRECT_HOLES_OR_FROM_INDEX || BUGGY_NAN }, {
  includes: function includes(el /* , fromIndex = 0 */) {
    var fromIndex = arguments.length > 1 ? arguments[1] : undefined;
    // eslint-disable-next-line no-self-compare -- NaN check
    return nativeIncludes && el === el ? nativeIncludes(this, el, fromIndex) : $includes(this, el, fromIndex);
  }
});

// https://tc39.es/ecma262/#sec-array.prototype-%symbol.unscopables%
addToUnscopables('includes');
