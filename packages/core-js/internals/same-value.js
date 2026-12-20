'use strict';
// `SameValue` abstract operation
// https://tc39.es/ecma262/#sec-samevalue
// not the native `Object.is` - Rhino 1.7.13-1.9.3 treats an integer and a double of the same value as different
module.exports = function is(x, y) {
  // eslint-disable-next-line no-self-compare -- NaN check
  return x === y ? x !== 0 || 1 / x === 1 / y : x !== x && y !== y;
};
