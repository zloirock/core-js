'use strict';
/* eslint-disable es/no-string-prototype-replaceall -- safe */
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var apply = require('../internals/function-apply');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var requireObjectCoercible = require('../internals/require-object-coercible');
var isCallable = require('../internals/is-callable');
var isObject = require('../internals/is-object');
var isRegExp = require('../internals/is-regexp');
var toString = require('../internals/to-string');
var getReplaceMethod = require('../internals/get-replace-method');
var getRegExpFlags = require('../internals/regexp-get-flags');
var getSubstitution = require('../internals/get-substitution');
var fails = require('../internals/fails');
var unicodeSets = require('../internals/regexp-unicode-sets-advance');
var wellKnownSymbol = require('../internals/well-known-symbol');

var MATCH = wellKnownSymbol('match');
var REPLACE = wellKnownSymbol('replace');
var BROKEN_UNICODE_SETS = unicodeSets.BROKEN;
var fixUnicodeSets = unicodeSets.fix;
// babel-minify and Closure Compiler can turn RegExp('(?=.)', 'gu') into /(?=.)/gu, a SyntaxError in engines without `u`.
var $RegExp = globalThis.RegExp;
var $TypeError = TypeError;
var indexOf = uncurryThis(''.indexOf);
var stringSlice = uncurryThis(''.slice);
var nativeReplaceAll = ''.replaceAll;
var UNICODE_REMOVAL_BUG;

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
  var unicodeRe;
  try {
    unicodeRe = $RegExp('(?=.)', 'gu');
  } catch (error) { return false; }
  if ('\uD83D\uDE00'.replaceAll(unicodeRe, '-') !== '-\uD83D\uDE00') return true;
  // JSC uses a separate path for empty replacements, fixed in Safari 18.0 and Bun 1.1.1.
  // https://bugs.webkit.org/show_bug.cgi?id=267011
  UNICODE_REMOVAL_BUG = fails(function () {
    return '\uD83D\uDE00'.replaceAll($RegExp('^|.', 'gu'), '') !== '\uD83D\uDE00';
  });
});
var getUnicode = UNICODE_REMOVAL_BUG && uncurryThisAccessor($RegExp.prototype, 'unicode', 'get');

// `String.prototype.replaceAll` method
// https://tc39.es/ecma262/#sec-string.prototype.replaceall
$({ target: 'String', proto: true, forced: BROKEN_REPLACE_ALL || UNICODE_REMOVAL_BUG || BROKEN_UNICODE_SETS }, {
  replaceAll: function replaceAll(searchValue, replaceValue) {
    var O = requireObjectCoercible(this);
    searchValue = fixUnicodeSets(searchValue, REPLACE);
    if (BROKEN_UNICODE_SETS && nativeReplaceAll && !BROKEN_REPLACE_ALL) return apply(nativeReplaceAll, O, [searchValue, replaceValue]);
    var isObjectSearch = isObject(searchValue);
    // Keep the native path for `v`: JSC's `@@replace` can split pairs even on non-empty replacements.
    if (getUnicode) {
      var removal = false;
      if (isObjectSearch && (replaceValue === '' || isObject(replaceValue) && !isCallable(replaceValue))) try {
        removal = getUnicode(searchValue);
      } catch (error) { /* non-RegExp or Proxy without internal slot */ }
      if (!removal) return call(nativeReplaceAll, O, searchValue, replaceValue);
    }
    var flags, replacer;
    if (isObjectSearch) {
      if (isRegExp(searchValue)) {
        flags = toString(requireObjectCoercible(getRegExpFlags(searchValue)));
        if (!~indexOf(flags, 'g')) throw new $TypeError('`.replaceAll` does not allow non-global regexes');
      }
      replacer = getReplaceMethod(searchValue);
      if (replacer !== undefined) return call(replacer, searchValue, O, replaceValue);
    }
    var string = toString(O);
    var searchString = toString(searchValue);
    var functionalReplace = isCallable(replaceValue);
    if (!functionalReplace) replaceValue = toString(replaceValue);
    var position = 0;
    var endOfLastMatch = 0;
    var result = '';
    while ((position = indexOf(string, searchString, position)) !== -1) {
      var replacement = functionalReplace
        ? toString(replaceValue(searchString, position, string))
        : getSubstitution(searchString, string, position, [], undefined, replaceValue);
      result += stringSlice(string, endOfLastMatch, position) + replacement;
      endOfLastMatch = position + searchString.length;
      // Stop here, `indexOf` clamps the position and finds an empty string at the end again.
      if (endOfLastMatch === string.length) return result;
      position += searchString.length || 1;
    }
    return result + stringSlice(string, endOfLastMatch);
  }
});
