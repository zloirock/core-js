'use strict';
var $ = require('../internals/export');
var $reduceRight = require('../internals/array-reduce').right;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');
var CHROME_VERSION = require('../internals/environment-v8-version');
var IS_NODE = require('../internals/environment-is-node');

// Chrome 80-82 has a critical bug
// https://issues.chromium.org/issues/40672866
var CHROME_BUG = !IS_NODE && CHROME_VERSION > 79 && CHROME_VERSION < 83;
// eslint-disable-next-line es/no-array-prototype-reduceright -- detection
var nativeReduceRight = [].reduceRight;
var USE_NATIVE = !CHROME_BUG && arrayMethodIsStrict('reduceRight');
var INCORRECT_TO_LENGTH = USE_NATIVE && !arrayMethodUsesToLength('reduceRight');

// `Array.prototype.reduceRight` method
// https://tc39.es/ecma262/#sec-array.prototype.reduceright
$({ target: 'Array', proto: true, forced: !USE_NATIVE || INCORRECT_TO_LENGTH }, {
  reduceRight: function reduceRight(callbackfn /* , initialValue */) {
    if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeReduceRight, this, arguments);
    return $reduceRight(this, callbackfn, arguments.length, arguments.length > 1 ? arguments[1] : undefined);
  }
});
