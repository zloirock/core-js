'use strict';
var $ = require('../internals/export');
var $some = require('../internals/array-iteration').some;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');

// eslint-disable-next-line es/no-array-prototype-some -- detection
var nativeSome = [].some;
var STRICT_METHOD = arrayMethodIsStrict('some');
var INCORRECT_TO_LENGTH = STRICT_METHOD && !arrayMethodUsesToLength('some');

// `Array.prototype.some` method
// https://tc39.es/ecma262/#sec-array.prototype.some
$({ target: 'Array', proto: true, forced: !STRICT_METHOD || INCORRECT_TO_LENGTH }, {
  some: function some(callbackfn /* , thisArg */) {
    if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeSome, this, arguments);
    return $some(this, callbackfn, arguments.length > 1 ? arguments[1] : undefined);
  }
});
