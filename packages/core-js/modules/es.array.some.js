'use strict';
var $ = require('../internals/export');
var $some = require('../internals/array-iteration').some;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');
var getNativeArrayIterationMethod = require('../internals/get-native-array-iteration-method');

var nativeSome = getNativeArrayIterationMethod('some');
var INCORRECT_TO_LENGTH = nativeSome && !arrayMethodUsesToLength('some');

// `Array.prototype.some` method
// https://tc39.es/ecma262/#sec-array.prototype.some
$({ target: 'Array', proto: true, forced: !nativeSome || INCORRECT_TO_LENGTH }, {
  some: function some(callbackfn /* , thisArg */) {
    if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeSome, this, arguments);
    return $some(this, callbackfn, arguments.length > 1 ? arguments[1] : undefined);
  }
});
