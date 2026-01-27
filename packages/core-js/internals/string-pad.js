'use strict';
var getBuiltInPrototypeMethod = require('../internals/get-built-in-prototype-method');
var uncurryThis = require('../internals/function-uncurry-this');
var toLength = require('../internals/to-length');
var toString = require('../internals/to-string');
var requireObjectCoercible = require('../internals/require-object-coercible');

// @dependency: es.string.repeat
var repeat = uncurryThis(getBuiltInPrototypeMethod('String', 'repeat'));
var stringSlice = uncurryThis(''.slice);
var floor = Math.floor;

// `String.prototype.{ padStart, padEnd }` methods implementation
var createMethod = function (IS_END) {
  return function ($this, maxLength, fillString) {
    var S = toString(requireObjectCoercible($this));
    var intMaxLength = toLength(maxLength);
    var stringLength = S.length;
    if (intMaxLength <= stringLength) return S;
    var fillStr = fillString === undefined ? ' ' : toString(fillString);
    var fillLen, stringFiller;
    if (fillStr === '') return S;
    fillLen = intMaxLength - stringLength;
    // without an extra copy of the filler since it could exceed the maximum string length
    stringFiller = repeat(fillStr, floor(fillLen / fillStr.length)) + stringSlice(fillStr, 0, fillLen % fillStr.length);
    return IS_END ? S + stringFiller : stringFiller + S;
  };
};

module.exports = {
  // `String.prototype.padStart` method
  // https://tc39.es/ecma262/#sec-string.prototype.padstart
  start: createMethod(false),
  // `String.prototype.padEnd` method
  // https://tc39.es/ecma262/#sec-string.prototype.padend
  end: createMethod(true),
};
