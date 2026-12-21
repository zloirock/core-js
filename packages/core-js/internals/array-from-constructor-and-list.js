'use strict';
var lengthOfArrayLike = require('../internals/length-of-array-like');

var $Array = Array;

module.exports = function (Constructor, list, $length) {
  var index = 0;
  var length = arguments.length > 2 ? $length : lengthOfArrayLike(list);
  // V8 3.19.13 can skip a constructor after repeated calls to Array at the same `new` site
  // https://github.com/v8/v8/commit/5b2c1a50d9d04167c8c83855365e86720ee4f3b6
  var result = Constructor === $Array ? $Array(length) : new Constructor(length);
  while (length > index) result[index] = list[index++];
  return result;
};
