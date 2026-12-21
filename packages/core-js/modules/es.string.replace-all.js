'use strict';
/* eslint-disable es/no-string-prototype-replaceall -- safe */
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var requireObjectCoercible = require('../internals/require-object-coercible');
var isCallable = require('../internals/is-callable');
var isObject = require('../internals/is-object');
var classof = require('../internals/classof-raw');
var isRegExp = require('../internals/is-regexp');
var toString = require('../internals/to-string');
var getMethod = require('../internals/get-method');
var getRegExpFlags = require('../internals/regexp-get-flags');
var getSubstitution = require('../internals/get-substitution');
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');
var IS_PURE = require('../internals/is-pure');

var MATCH = wellKnownSymbol('match');
var REPLACE = wellKnownSymbol('replace');
// babel-minify and Closure Compiler can turn RegExp('(?=.)', 'gu') into /(?=.)/gu, a SyntaxError in engines without `u`.
var $RegExp = globalThis.RegExp;
var $TypeError = TypeError;
var indexOf = uncurryThis(''.indexOf);
var replace = uncurryThis(''.replace);
var stringSlice = uncurryThis(''.slice);
var max = Math.max;
var nativeReplaceAll = ''.replaceAll;
var unicodeRe;

// Safari 13.1 calls a null `@@replace`. Rhino 1.7.15-1.8.1 ignores it.
// es-shims string.prototype.replaceall 1.0.6 checks the global flag even when `@@match` is false.
// Some polyfills delegate to `String#replace`, replacing only the first literal match.
var BROKEN_REPLACE_ALL = !!nativeReplaceAll && fails(function () {
  var re = /a/;
  re[MATCH] = false;
  re[REPLACE] = null;
  // eslint-disable-next-line regexp/no-missing-g-flag -- `@@match` is false
  if ('a/a//a/'.replaceAll(re, '') !== 'a') return true;
  // JSC before Safari 16.5 / Bun 0.7.1 splits surrogate pairs after empty Unicode matches.
  // https://github.com/WebKit/WebKit/pull/14123
  // Avoid an empty match at the end of the string. Older core-js polyfills can loop there.
  try {
    unicodeRe = $RegExp('(?=.)', 'gu');
  } catch (error) { return false; }
  return '\uD83D\uDE00'.replaceAll(unicodeRe, '-') !== '-\uD83D\uDE00';
});

// JSC uses a separate path for empty replacements, fixed in Safari 18.0 and Bun 1.1.1.
// https://bugs.webkit.org/show_bug.cgi?id=267011
var UNICODE_REMOVAL_BUG = unicodeRe && !BROKEN_REPLACE_ALL && fails(function () {
  return '\uD83D\uDE00'.replaceAll($RegExp('^|.', 'gu'), '') !== '\uD83D\uDE00';
});
var getUnicode = UNICODE_REMOVAL_BUG && uncurryThisAccessor($RegExp.prototype, 'unicode', 'get');

// `String.prototype.replaceAll` method
// https://tc39.es/ecma262/#sec-string.prototype.replaceall
$({ target: 'String', proto: true, forced: BROKEN_REPLACE_ALL || UNICODE_REMOVAL_BUG }, {
  replaceAll: function replaceAll(searchValue, replaceValue) {
    var O = requireObjectCoercible(this);
    var isObjectSearch = isObject(searchValue);
    // Keep the native path for `v`: JSC's `@@replace` can split pairs even on non-empty replacements.
    if (getUnicode) {
      var removal = false;
      if (isObjectSearch && (replaceValue === '' || isObject(replaceValue) && !isCallable(replaceValue))) try {
        removal = getUnicode(searchValue);
      } catch (error) { /* non-RegExp or Proxy without internal slot */ }
      if (!removal) return call(nativeReplaceAll, O, searchValue, replaceValue);
    }
    var flags, replacer, string, searchString, functionalReplace, searchLength, advanceBy, position, replacement;
    var endOfLastMatch = 0;
    var result = '';
    if (isObjectSearch) {
      if (isRegExp(searchValue)) {
        flags = toString(requireObjectCoercible(getRegExpFlags(searchValue)));
        if (!~indexOf(flags, 'g')) throw new $TypeError('`.replaceAll` does not allow non-global regexes');
      }
      replacer = getMethod(searchValue, REPLACE);
      if (replacer !== undefined) return call(replacer, searchValue, O, replaceValue);
      // In pure mode or another realm, RegExp.prototype can lack `@@replace`.
      if (IS_PURE && classof(searchValue) === 'RegExp' && !(REPLACE in searchValue)) {
        return replace(toString(O), searchValue, replaceValue);
      }
    }
    string = toString(O);
    searchString = toString(searchValue);
    functionalReplace = isCallable(replaceValue);
    if (!functionalReplace) replaceValue = toString(replaceValue);
    searchLength = searchString.length;
    advanceBy = max(1, searchLength);
    position = indexOf(string, searchString);
    while (position !== -1) {
      replacement = functionalReplace
        ? toString(replaceValue(searchString, position, string))
        : getSubstitution(searchString, string, position, [], undefined, replaceValue);
      result += stringSlice(string, endOfLastMatch, position) + replacement;
      endOfLastMatch = position + searchLength;
      position = position + advanceBy > string.length ? -1 : indexOf(string, searchString, position + advanceBy);
    }
    if (endOfLastMatch < string.length) {
      result += stringSlice(string, endOfLastMatch);
    }
    return result;
  }
});
