'use strict';
var $ = require('../internals/export');

// eslint-disable-next-line es/no-math-clz32 -- required for testing
var $clz32 = Math.clz32;
var floor = Math.floor;
var log = Math.log;
var LOG2E = Math.LOG2E;

// Rhino < 1.7.15 bug, wrong results on some powers of two: https://github.com/mozilla/rhino/pull/1430
var FORCED = !!$clz32 && $clz32(8) !== 28;

// `Math.clz32` method
// https://tc39.es/ecma262/#sec-math.clz32
$({ target: 'Math', stat: true, forced: FORCED }, {
  clz32: function clz32(x) {
    var n = x >>> 0;
    return n ? 31 - floor(log(n + 0.5) * LOG2E) : 32;
  },
});
