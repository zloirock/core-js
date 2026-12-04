'use strict';
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var uncurryThis = require('../internals/function-uncurry-this');
var toString = require('../internals/to-string');
var trimStart = require('../internals/string-trim').start;
var whitespaces = require('../internals/whitespaces');

var charAt = uncurryThis(''.charAt);
var $parseFloat = globalThis.parseFloat;
var Symbol = globalThis.Symbol;
var ITERATOR = Symbol && Symbol.iterator;
var FORCED = 1 / $parseFloat(whitespaces + '-0') !== -Infinity
  // Chrome 58-, Edge 14-, FF51-, IE, Safari 7.1-12.0 and Rhino 1.7 on Java 8 skip U+180E as a whitespace
  || $parseFloat('\u180E1') === 1
  // MS Edge 18- broken with boxed symbols
  || (ITERATOR && !fails(function () { $parseFloat(Object(ITERATOR)); }));

// `parseFloat` method
// https://tc39.es/ecma262/#sec-parsefloat-string
module.exports = FORCED ? function parseFloat(string) {
  var trimmedString = trimStart(toString(string));
  // a number can't start with a non-ASCII character, but native methods can skip U+0085 and U+180E as whitespaces
  var result = $parseFloat(trimmedString > '~' ? '' : trimmedString);
  return result === 0 && charAt(trimmedString, 0) === '-' ? -0 : result;
} : $parseFloat;
