'use strict';
var $ = require('../internals/export');
var toIntegerOrInfinity = require('../internals/to-integer-or-infinity');
var toString = require('../internals/to-string');
var requireObjectCoercible = require('../internals/require-object-coercible');
var V8_VERSION = require('../internals/environment-v8-version');

var $RangeError = RangeError;
var floor = Math.floor;

// V8 ~ Chrome 41-48 throws an error on an empty string with a huge count
// detected by the version since such a call can hang in third-party polyfills
var FORCED = V8_VERSION && V8_VERSION < 49;

// `String.prototype.repeat` method
// https://tc39.es/ecma262/#sec-string.prototype.repeat
$({ target: 'String', proto: true, forced: FORCED }, {
  repeat: function repeat(count) {
    var str = toString(requireObjectCoercible(this));
    var result = '';
    var n = toIntegerOrInfinity(count);
    if (n < 0 || n === Infinity) throw new $RangeError('Wrong number of repetitions');
    for (;n > 0; (n = floor(n / 2)) && (str += str)) if (n % 2) result += str;
    return result;
  },
});
