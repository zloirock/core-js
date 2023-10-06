'use strict';
var $ = require('../internals/export');
var fails = require('../internals/fails');
var expm1 = require('../internals/math-expm1');

var abs = Math.abs;
var E = Math.E;

var FORCED = fails(function () {
  // eslint-disable-next-line es/no-math-sinh -- required for testing
  var sinh = Math.sinh;
  return sinh(-2e-17) !== -2e-17
    // V8 ~ Chrome < 53 bug, imprecise on big arguments and Infinity on the largest ones
    || sinh(710.4758600739439) === Infinity;
});

// `Math.sinh` method
// https://tc39.es/ecma262/#sec-math.sinh
// V8 near Chromium 38 has a problem with very small numbers
$({ target: 'Math', stat: true, forced: FORCED }, {
  sinh: function sinh(x) {
    var n = +x;
    return abs(n) < 1 ? (expm1(n) - expm1(-n)) / 2 : (expm1(n - 1) - expm1(-n - 1)) * (E / 2);
  },
});
