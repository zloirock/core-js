'use strict';
var uncurryThis = require('../internals/function-uncurry-this');

var charAt = uncurryThis(''.charAt);

// EscapeRegExpPattern, optionally replacing dots outside character classes with `dot` for the dotAll polyfill.
module.exports = function (pattern, dot) {
  var result = '';
  var brackets = false;
  for (var i = 0; i < pattern.length; i++) {
    var char = charAt(pattern, i);
    var escaped = char === '\\';
    if (escaped) char = charAt(pattern, ++i);
    switch (char) {
      case '\n': result += '\\n'; continue;
      case '\r': result += '\\r'; continue;
      case '\u2028': result += '\\u2028'; continue;
      case '\u2029': result += '\\u2029'; continue;
    }
    if (escaped) result += '\\';
    else if (char === '[') brackets = true;
    else if (char === ']') brackets = false;
    else if (!brackets && char === '/') char = '\\/';
    else if (!brackets && dot && char === '.') char = dot;
    result += char;
  } return result || '(?:)';
};
