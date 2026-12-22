'use strict';
/* eslint-disable es/no-array-prototype-includes -- required for testing */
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
    // eslint-disable-next-line no-sparse-arrays -- detection
    || [, 1].includes(undefined, 1)
    // Third-party shims (e.g. `array-includes`) convert `fromIndex` on an empty array
    // eslint-disable-next-line no-throw-literal, unicorn/no-unnecessary-boolean-comparison -- expect false
    || [].includes(0, { valueOf: function () { throw 1; } }) !== false
    // V8 5.4 - 7.1 finds `undefined` beyond the length of array-likes and fails if the conversion of `fromIndex` shortens the array
    // https://issues.chromium.org/issues/41421698
    // V8 5.4 - 5.7 also truncates `fromIndex` to 32 bits and misses inherited elements after such a conversion
    // https://issues.chromium.org/issues/42209296
    || [].includes.call({ length: 1 }, undefined, 1);
});

// Hermes < 0.13 compares NaN bits, https://github.com/meta/hermes/pull/1329
// the probe uses values created at runtime: minifiers fold `-NaN`, and SWC turns `NaN` into `0 / 0`, which is a negative NaN on x86
var BUGGY_NAN = !INCORRECT_HOLES_OR_FROM_INDEX && fails(function () {
  // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
  var nan = parseFloat('x');
  return ![nan].includes(-nan);
});

// the native method stays in use for other values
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
