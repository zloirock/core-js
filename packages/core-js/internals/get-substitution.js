'use strict';
var uncurryThis = require('../internals/function-uncurry-this');
var toObject = require('../internals/to-object');
var toString = require('../internals/to-string');

var charAt = uncurryThis(''.charAt);
var indexOf = uncurryThis(''.indexOf);
var stringSlice = uncurryThis(''.slice);

// `GetSubstitution` abstract operation
// https://tc39.es/ecma262/#sec-getsubstitution
// the template is parsed without a regexp - it would be observable via a patched `RegExp.prototype.exec`
// and the legacy static `RegExp` properties
module.exports = function (matched, str, position, captures, namedCaptures, replacement) {
  var m = captures.length;
  var result = '';
  var index = 0;
  var start, ch, next, n, end, capture;
  if (namedCaptures !== undefined) namedCaptures = toObject(namedCaptures);
  while ((start = indexOf(replacement, '$', index)) !== -1) {
    if (start > index) result += stringSlice(replacement, index, start);
    ch = charAt(replacement, start + 1);
    index = start + 2;
    if (ch === '$') result += '$';
    else if (ch === '&') result += matched;
    else if (ch === '`') result += stringSlice(str, 0, position);
    else if (ch === "'") result += stringSlice(str, position + matched.length);
    else if (ch === '<' && namedCaptures !== undefined) {
      end = indexOf(replacement, '>', index);
      if (end === -1) {
        // without a closing bracket, the rest of the template has no named references
        namedCaptures = undefined;
        result += '$<';
      } else {
        capture = namedCaptures[stringSlice(replacement, index, end)];
        index = end + 1;
        if (capture !== undefined) result += toString(capture);
      }
    } else if (ch >= '0' && ch <= '9') {
      n = +ch;
      // two digits exceeding the number of captures are one digit followed by a literal digit
      if (n * 10 <= m) {
        next = charAt(replacement, index);
        if (next >= '0' && next <= '9' && n * 10 + +next <= m) {
          n = n * 10 + +next;
          ch += next;
          index++;
        }
      }
      if (n === 0 || n > m) result += '$' + ch;
      else if (captures[n - 1] !== undefined) result += captures[n - 1];
    } else {
      result += '$';
      index = start + 1;
    }
  }
  if (index < replacement.length) result += index ? stringSlice(replacement, index) : replacement;
  return result;
};
