'use strict';
var $ = require('../internals/export');
var fails = require('../internals/fails');
var is = require('../internals/same-value');

// the probes use values created at runtime: minifiers fold `'a'.length` and `-NaN`,
// and SWC turns `NaN` into `0 / 0`, which is a negative NaN on x86
var FORCED = fails(function () {
  // eslint-disable-next-line es/no-object-is -- required for testing
  var $is = Object.is;
  // eslint-disable-next-line math/no-static-nan-calculations -- feature detection
  var nan = parseFloat('x');
  // Rhino 1.7.13-1.9.3 treats an integer (a function length) and a double of the same value as different
  // https://github.com/mozilla/rhino/pull/2469
  return !$is($is.length, +$is.length)
    // Hermes < 0.13 compares NaN bits, https://github.com/facebook/hermes/commit/3424597ae5154d80492975cc06f75eab9fed0383
    || !$is(nan, -nan);
});

// `Object.is` method
// https://tc39.es/ecma262/#sec-object.is
$({ target: 'Object', stat: true, forced: FORCED }, {
  is: is
});
