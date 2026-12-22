'use strict';
var $ = require('../internals/export');
var $reduceRight = require('../internals/array-reduce').right;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');
var getNativeArrayIterationMethod = require('../internals/get-native-array-iteration-method');
var CHROME_VERSION = require('../internals/environment-v8-version');
var IS_NODE = require('../internals/environment-is-node');

// Chrome 80-82 has a critical bug
// https://issues.chromium.org/issues/40672866
var CHROME_BUG = !IS_NODE && CHROME_VERSION > 79 && CHROME_VERSION < 83;
var nativeReduceRight = !CHROME_BUG && getNativeArrayIterationMethod('reduceRight');
var INCORRECT_TO_LENGTH = nativeReduceRight && !arrayMethodUsesToLength('reduceRight');

// `Array.prototype.reduceRight` method
// https://tc39.es/ecma262/#sec-array.prototype.reduceright
$({ target: 'Array', proto: true, forced: !nativeReduceRight || INCORRECT_TO_LENGTH }, {
  reduceRight: function reduceRight(callbackfn /* , initialValue */) {
    if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeReduceRight, this, arguments);
    return $reduceRight(this, callbackfn, arguments.length, arguments.length > 1 ? arguments[1] : undefined);
  }
});
