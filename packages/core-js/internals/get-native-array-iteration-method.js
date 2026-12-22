'use strict';
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var fails = require('../internals/fails');

// Returns `undefined` if the native method is missing, not strict or has one of the bugs below
module.exports = function (METHOD_NAME) {
  if (!arrayMethodIsStrict(METHOD_NAME)) return;
  var method = [][METHOD_NAME];
  // eslint-disable-next-line es/no-object-setprototypeof -- the affected engines support it
  var setPrototypeOf = Object.setPrototypeOf;
  // V8 3.31 - 5.0 (Chrome 41-50, io.js 1-3, Node 4.0-6.4) skips inherited indices after the callback shortens a packed array
  // https://codereview.chromium.org/1706213002
  // `reduceRight` in V8 5.9 - 6.2 (Chrome 59-62, Node 8.3-9) also visits inherited indices beyond the length of the array
  // https://chromium-review.googlesource.com/c/v8/v8/+/700676
  if (setPrototypeOf && fails(function () {
    var array = [1, 1, 1, 1];
    var calls = 0;
    setPrototypeOf(array, { 2: 1, 3: 1, 4: 1 });
    method.call(array, function () {
      calls++;
      // third-party shims can loop until the index equals the current length, keep it reachable
      array.length = 2;
      return METHOD_NAME === 'every';
    }, 0);
    // the string key is not affected by the bug, the check also skips fake `setPrototypeOf`
    return calls !== 4 && '2' in array;
  })) return;
  return method;
};
