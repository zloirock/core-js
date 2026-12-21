'use strict';
var $forEach = require('../internals/array-iteration').forEach;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');

// eslint-disable-next-line es/no-array-prototype-foreach -- detection
var nativeForEach = [].forEach;
var STRICT_METHOD = arrayMethodIsStrict('forEach');
var INCORRECT_TO_LENGTH = STRICT_METHOD && !arrayMethodUsesToLength('forEach');

// `Array.prototype.forEach` method implementation
// https://tc39.es/ecma262/#sec-array.prototype.foreach
module.exports = !STRICT_METHOD || INCORRECT_TO_LENGTH ? function forEach(callbackfn /* , thisArg */) {
  if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeForEach, this, arguments);
  return $forEach(this, callbackfn, arguments.length > 1 ? arguments[1] : undefined);
} : nativeForEach;
