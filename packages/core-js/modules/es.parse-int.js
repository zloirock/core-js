'use strict';
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var fails = require('../internals/fails');
var uncurryThis = require('../internals/function-uncurry-this');
var toString = require('../internals/to-string');
var trimStart = require('../internals/string-trim').start;
var whitespaces = require('../internals/whitespaces');

var $parseInt = globalThis.parseInt;
var Symbol = globalThis.Symbol;
var ITERATOR = Symbol && Symbol.iterator;
var stringSlice = uncurryThis(''.slice);
var FORCED = $parseInt(whitespaces + '08') !== 8 || $parseInt(whitespaces + '0x16') !== 22
  // Chrome 58-, Edge 14-, FF51-, IE, Safari 7.1-12.0 and Rhino 1.7 on Java 8 skip U+180E as a whitespace
  || $parseInt('\u180E1') === 1
  // MS Edge 18- broken with boxed symbols
  || (ITERATOR && !fails(function () { $parseInt(Object(ITERATOR)); }));

// `parseInt` method
// https://tc39.es/ecma262/#sec-parseint-string-radix
$({ global: true, forced: FORCED }, {
  parseInt: function parseInt(string, radix) {
    var S = trimStart(toString(string));
    // a number can't start with a non-ASCII character, but native methods can skip U+0085 and U+180E as whitespaces
    if (S > '~') S = '';
    // `/^[+-]?0x/i` without a regular expression
    var start = S < '0' ? 1 : 0;
    var prefix = stringSlice(S, start, start + 2);
    return $parseInt(S, (radix >>> 0) || (prefix === '0x' || prefix === '0X' ? 16 : 10));
  },
});
