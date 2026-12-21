'use strict';
var $ = require('../internals/export');
var $every = require('../internals/array-iteration').every;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');

// eslint-disable-next-line es/no-array-prototype-every -- detection
var nativeEvery = [].every;
var STRICT_METHOD = arrayMethodIsStrict('every');
var INCORRECT_TO_LENGTH = STRICT_METHOD && !arrayMethodUsesToLength('every');

// `Array.prototype.every` method
// https://tc39.es/ecma262/#sec-array.prototype.every
$({ target: 'Array', proto: true, forced: !STRICT_METHOD || INCORRECT_TO_LENGTH }, {
  every: function every(callbackfn /* , thisArg */) {
    if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeEvery, this, arguments);
    return $every(this, callbackfn, arguments.length > 1 ? arguments[1] : undefined);
  }
});
