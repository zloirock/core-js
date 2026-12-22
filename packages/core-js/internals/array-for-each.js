'use strict';
var $forEach = require('../internals/array-iteration').forEach;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');
var getNativeArrayIterationMethod = require('../internals/get-native-array-iteration-method');

var nativeForEach = getNativeArrayIterationMethod('forEach');
var INCORRECT_TO_LENGTH = nativeForEach && !arrayMethodUsesToLength('forEach');

// `Array.prototype.forEach` method implementation
// https://tc39.es/ecma262/#sec-array.prototype.foreach
module.exports = !nativeForEach || INCORRECT_TO_LENGTH ? function forEach(callbackfn /* , thisArg */) {
  if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeForEach, this, arguments);
  return $forEach(this, callbackfn, arguments.length > 1 ? arguments[1] : undefined);
} : nativeForEach;
