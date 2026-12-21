'use strict';
var $ = require('../internals/export');
var $reduce = require('../internals/array-reduce').left;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodIsStrict = require('../internals/array-method-is-strict');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');
var CHROME_VERSION = require('../internals/environment-v8-version');
var IS_NODE = require('../internals/environment-is-node');

// Chrome 80-82 has a critical bug
// https://issues.chromium.org/issues/40672866
var CHROME_BUG = !IS_NODE && CHROME_VERSION > 79 && CHROME_VERSION < 83;
// eslint-disable-next-line es/no-array-prototype-reduce -- detection
var nativeReduce = [].reduce;
var USE_NATIVE = !CHROME_BUG && arrayMethodIsStrict('reduce');
var INCORRECT_TO_LENGTH = USE_NATIVE && !arrayMethodUsesToLength('reduce');

// `Array.prototype.reduce` method
// https://tc39.es/ecma262/#sec-array.prototype.reduce
$({ target: 'Array', proto: true, forced: !USE_NATIVE || INCORRECT_TO_LENGTH }, {
  reduce: function reduce(callbackfn /* , initialValue */) {
    if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeReduce, this, arguments);
    var length = arguments.length;
    return $reduce(this, callbackfn, length, length > 1 ? arguments[1] : undefined);
  }
});
