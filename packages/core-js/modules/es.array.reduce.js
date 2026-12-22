'use strict';
var $ = require('../internals/export');
var $reduce = require('../internals/array-reduce').left;
var apply = require('../internals/function-apply');
var isArray = require('../internals/is-array');
var arrayMethodUsesToLength = require('../internals/array-method-uses-to-length');
var getNativeArrayIterationMethod = require('../internals/get-native-array-iteration-method');
var CHROME_VERSION = require('../internals/environment-v8-version');
var IS_NODE = require('../internals/environment-is-node');

// Chrome 80-82 has a critical bug
// https://issues.chromium.org/issues/40672866
var CHROME_BUG = !IS_NODE && CHROME_VERSION > 79 && CHROME_VERSION < 83;
var nativeReduce = !CHROME_BUG && getNativeArrayIterationMethod('reduce');
var INCORRECT_TO_LENGTH = nativeReduce && !arrayMethodUsesToLength('reduce');

// `Array.prototype.reduce` method
// https://tc39.es/ecma262/#sec-array.prototype.reduce
$({ target: 'Array', proto: true, forced: !nativeReduce || INCORRECT_TO_LENGTH }, {
  reduce: function reduce(callbackfn /* , initialValue */) {
    if (INCORRECT_TO_LENGTH && this !== undefined && isArray(this)) return apply(nativeReduce, this, arguments);
    var length = arguments.length;
    return $reduce(this, callbackfn, length, length > 1 ? arguments[1] : undefined);
  }
});
