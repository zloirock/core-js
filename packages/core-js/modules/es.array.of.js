'use strict';
var $ = require('../internals/export');
var fails = require('../internals/fails');
var isConstructor = require('../internals/is-constructor');
var createProperty = require('../internals/create-property');
var setArrayLength = require('../internals/array-set-length');

var $Array = Array;

var ISNT_GENERIC = fails(function () {
  var F = function () { /* empty */ };
  // eslint-disable-next-line es/no-array-of -- safe
  return !($Array.of.call(F) instanceof F);
});

// `Array.of` method
// https://tc39.es/ecma262/#sec-array.of
// WebKit Array.of isn't generic
$({ target: 'Array', stat: true, forced: ISNT_GENERIC }, {
  of: function of(/* ...args */) {
    var index = 0;
    var argumentsLength = arguments.length;
    // V8 3.19.13 can skip a constructor after repeated calls to Array at the same `new` site
    // https://github.com/v8/v8/commit/5b2c1a50d9d04167c8c83855365e86720ee4f3b6
    var result = this !== $Array && isConstructor(this) ? new this(argumentsLength) : $Array(argumentsLength);
    while (argumentsLength > index) createProperty(result, index, arguments[index++]);
    setArrayLength(result, argumentsLength);
    return result;
  }
});
