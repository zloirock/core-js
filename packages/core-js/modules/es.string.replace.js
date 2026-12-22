'use strict';
var globalThis = require('../internals/global-this');
var apply = require('../internals/function-apply');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var fixRegExpWellKnownSymbolLogic = require('../internals/fix-regexp-well-known-symbol-logic');
var fails = require('../internals/fails');
var anObject = require('../internals/an-object');
var isCallable = require('../internals/is-callable');
var classof = require('../internals/classof-raw');
var hasRegExpMatcher = require('../internals/regexp-has-matcher');
var isObject = require('../internals/is-object');
var toIntegerOrInfinity = require('../internals/to-integer-or-infinity');
var toLength = require('../internals/to-length');
var toString = require('../internals/to-string');
var requireObjectCoercible = require('../internals/require-object-coercible');
var advanceStringIndex = require('../internals/advance-string-index');
var getMethod = require('../internals/get-method');
var getPrototypeOf = require('../internals/object-get-prototype-of');
var getSubstitution = require('../internals/get-substitution');
var getRegExpFlags = require('../internals/regexp-get-flags');
var regExpExec = require('../internals/regexp-exec-abstract');
var wellKnownSymbol = require('../internals/well-known-symbol');

var REPLACE = wellKnownSymbol('replace');
// babel-minify and Closure Compiler can turn RegExp('(?=.)', 'gu') into /(?=.)/gu, a SyntaxError in engines without `u`.
var $RegExp = globalThis.RegExp;
var max = Math.max;
var min = Math.min;
var push = uncurryThis([].push);
var stringIndexOf = uncurryThis(''.indexOf);
var stringLastIndexOf = uncurryThis(''.lastIndexOf);
var stringSlice = uncurryThis(''.slice);

var maybeToString = function (it) {
  return it === undefined ? it : toString(it);
};

// IE <= 11 replaces $0 with the whole match, as if it was $&
// https://stackoverflow.com/questions/6024666/getting-ie-to-replace-a-regex-with-the-literal-string-0
var REPLACE_KEEPS_$0 = (function () {
  // eslint-disable-next-line regexp/prefer-escape-replacement-dollar-char -- required for testing
  return 'a'.replace(/./, '$0') === '$0';
})();

// Safari <= 13.0.3(?) substitutes nth capture where n>m with an empty string
var REGEXP_REPLACE_SUBSTITUTES_UNDEFINED_CAPTURE = (function () {
  if (/./[REPLACE]) {
    return /./[REPLACE]('a', '$0') === '';
  }
  return false;
})();

// ChakraCore ignores the `u` flag in `AdvanceStringIndex` in both `String#replace` and `RegExp#@@replace`;
// JSC ignores it in `String#replace` before Safari 16.5 / Bun 0.7.1 (https://github.com/WebKit/WebKit/pull/14123).
// Avoid an empty match at the end of the string. Older core-js polyfills can loop there.
var unicodeRe;
try {
  unicodeRe = $RegExp('(?=.)', 'gu');
} catch (error) { /* no native u flag */ }
var UNICODE_STRING_BUG = unicodeRe && fails(function () {
  return '\uD83D\uDE00'.replace(unicodeRe, '-') !== '-\uD83D\uDE00';
});
// JSC uses a separate path for empty replacements, fixed in Safari 18.0 and Bun 1.1.1.
// https://bugs.webkit.org/show_bug.cgi?id=267011
var UNICODE_REMOVAL_BUG = unicodeRe && !UNICODE_STRING_BUG && fails(function () {
  return '\uD83D\uDE00'.replace($RegExp('^|.', 'gu'), '') !== '\uD83D\uDE00';
});
var UNICODE_REPLACE_BUG = UNICODE_STRING_BUG && fails(function () {
  return unicodeRe[REPLACE]('\uD83D\uDE00', '-') !== '-\uD83D\uDE00';
});

// Reuse the named groups probe to check that an empty Unicode match advances past the end.
// core-js < 3.49 can loop here after another copy replaces `exec`. Stop on the second call
// and avoid delegating back to the broken @@replace.
var REPLACE_SUPPORTS_NAMED_GROUPS = !fails(function () {
  var re = unicodeRe || /./;
  var calls = 0;
  re.exec = function () {
    if (calls++) {
      if (this.lastIndex === 0) UNICODE_REPLACE_BUG = true;
      return null;
    }
    var result = [''];
    result.groups = { a: '7' };
    return result;
  };
  return ''.replace(re, '$<a>') !== '7';
});

// Safari and Bun < 1.4.0 ignore lastIndex for a non-global sticky RegExp in String#replace.
// https://bugs.webkit.org/show_bug.cgi?id=297193
var stickyRe, globalStickyRe;
if (!UNICODE_REPLACE_BUG) try {
  stickyRe = $RegExp('a', 'y');
  globalStickyRe = $RegExp('a', 'gy');
} catch (error) { /* no native y flag */ }
var STICKY_STRING_BUG = stickyRe && fails(function () {
  stickyRe.lastIndex = 1;
  return 'aa'.replace(stickyRe, 'b') !== 'ab' || stickyRe.lastIndex !== 2;
});
var REPLACE_BUGS = !REPLACE_SUPPORTS_NAMED_GROUPS || !REPLACE_KEEPS_$0 ||
  REGEXP_REPLACE_SUBSTITUTES_UNDEFINED_CAPTURE || UNICODE_REPLACE_BUG;
// Rhino 1.9.1-1.9.3 starts a global sticky replacement at lastIndex instead of 0.
var STICKY_REPLACE_BUG = !REPLACE_BUGS && globalStickyRe && fails(function () {
  globalStickyRe.lastIndex = 1;
  return globalStickyRe[REPLACE]('aa', 'b') !== 'bb' || globalStickyRe.lastIndex !== 0;
});

// @@replace logic
fixRegExpWellKnownSymbolLogic('replace', function (_, nativeReplace, maybeCallNative, nonDelegating, onlyStringForced, delegatesToExec) {
  // IE, EdgeHTML, V8 < 5.0, Firefox < 49 and Safari < 10 handle RegExp
  // without `@@replace`, even when an older core-js adds symbol delegation.
  var FALLBACK_TO_REGEXP = nonDelegating || !fails(function () {
    var re = /a/;
    re[REPLACE] = undefined;
    return call(nativeReplace, 'a', re, 'b') !== 'b';
  });
  var UNSAFE_SUBSTITUTE = REGEXP_REPLACE_SUBSTITUTES_UNDEFINED_CAPTURE ? '$' : '$0';
  var ObjectPrototype = Object.prototype;
  var RegExpPrototype = $RegExp.prototype;
  var nativeRegExpReplace = RegExpPrototype[REPLACE];
  var toSource = RegExpPrototype.toSource;
  var $nativeReplace = uncurryThis(nativeReplace);
  var getGlobal = uncurryThisAccessor(RegExpPrototype, 'global', 'get');
  var getUnicode = UNICODE_REMOVAL_BUG && uncurryThisAccessor(RegExpPrototype, 'unicode', 'get');
  var getSticky = uncurryThisAccessor(RegExpPrototype, 'sticky', 'get');

  return [
    // `String.prototype.replace` method
    // https://tc39.es/ecma262/#sec-string.prototype.replace
    function replace(searchValue, replaceValue) {
      var O = requireObjectCoercible(this);
      var isObjectSearch = isObject(searchValue);
      // Older JSC also needs the Unicode workaround, even if coercion changes the flags.
      if (onlyStringForced && !UNICODE_STRING_BUG && getGlobal && getSticky) {
        var buggy = false;
        if (isObjectSearch) try {
          // Avoid throwing on plain objects, but include RegExp subclasses.
          buggy = getPrototypeOf(searchValue) !== ObjectPrototype && (
            getUnicode && (replaceValue === '' || isObject(replaceValue) && !isCallable(replaceValue)) && getGlobal(searchValue)
              ? getUnicode(searchValue)
              : getSticky(searchValue) && !getGlobal(searchValue)
          );
        } catch (error) { /* non-RegExp or Proxy without internal slot */ }
        if (!buggy) return $nativeReplace(this, searchValue, replaceValue);
      }
      var replacer = isObjectSearch ? getMethod(searchValue, REPLACE) : undefined;
      if (replacer !== undefined) return call(replacer, searchValue, O, replaceValue);
      var S = toString(O);
      // A foreign RegExp can lack `@@replace`. An explicit null disables it.
      if (
        FALLBACK_TO_REGEXP && isObjectSearch &&
        (hasRegExpMatcher ? hasRegExpMatcher(searchValue) : classof(searchValue) === 'RegExp') &&
        !(REPLACE in searchValue)
      ) return call(nativeReplace, S, searchValue, replaceValue);
      // Node 0.12 and 4 skip replacement coercion if the search fails.
      return call(nativeReplace, S, toString(searchValue), isCallable(replaceValue) ? replaceValue : toString(replaceValue));
    },
    // `RegExp.prototype[@@replace]` method
    // https://tc39.es/ecma262/#sec-regexp.prototype-%symbol.replace%
    function (string, replaceValue) {
      var rx = anObject(this);
      var S = toString(string);

      var functionalReplace = isCallable(replaceValue);
      if (!functionalReplace) replaceValue = toString(replaceValue);
      // Keep Rhino's native handling of negative lastIndex outside gy. Its toSource
      // exposes the matcher's flags without invoking the flags getter twice.
      if (STICKY_REPLACE_BUG && delegatesToExec && isCallable(toSource)) {
        var literal;
        try {
          literal = call(toSource, rx);
        } catch (error) { /* generic receiver */ }
        var start = literal ? stringLastIndexOf(literal, '/') + 1 : 0;
        if (!literal || !~stringIndexOf(literal, 'g', start) || !~stringIndexOf(literal, 'y', start)) {
          return call(nativeRegExpReplace, rx, S, replaceValue);
        }
      }
      var flags = toString(getRegExpFlags(rx));

      if (
        // On ChakraCore a previous core-js wrapper would read `exec` again, even without `u`.
        !UNICODE_REPLACE_BUG && !STICKY_REPLACE_BUG &&
        typeof replaceValue == 'string' &&
        !~stringIndexOf(replaceValue, UNSAFE_SUBSTITUTE) &&
        !~stringIndexOf(replaceValue, '$<') &&
        !~stringIndexOf(flags, 'y')
      ) {
        var res = maybeCallNative(nativeReplace, rx, S, replaceValue);
        if (res.done) return res.value;
      }

      var global = !!~stringIndexOf(flags, 'g');
      var fullUnicode;
      if (global) {
        fullUnicode = !!~stringIndexOf(flags, 'u') || !!~stringIndexOf(flags, 'v');
        rx.lastIndex = 0;
      }

      var results = [];
      var result;
      while (true) {
        result = regExpExec(rx, S);
        if (result === null) break;

        push(results, result);
        if (!global) break;

        var matchStr = toString(result[0]);
        if (matchStr === '') rx.lastIndex = advanceStringIndex(S, toLength(rx.lastIndex), fullUnicode);
      }

      var accumulatedResult = '';
      var nextSourcePosition = 0;
      for (var i = 0; i < results.length; i++) {
        result = results[i];

        var resultLength = toLength(result.length);
        var matched = toString(result[0]);
        var position = max(min(toIntegerOrInfinity(result.index), S.length), 0);
        // For a functional replacement, the captures become its arguments.
        var captures = functionalReplace ? [matched] : [];
        var replacement;
        // NOTE: The loop appends the equivalent of
        //   result.slice(1).map(maybeToString)
        // but for some reason `nativeSlice.call(result, 1, result.length)` (called in
        // the slice polyfill when slicing native arrays) "doesn't work" in safari 9 and
        // causes a crash (https://pastebin.com/N21QzeQA) when trying to debug it.
        for (var j = 1; j < resultLength; j++) push(captures, maybeToString(result[j]));
        var namedCaptures = result.groups;
        if (functionalReplace) {
          push(captures, position, S);
          if (namedCaptures !== undefined) push(captures, namedCaptures);
          replacement = toString(apply(replaceValue, undefined, captures));
        } else {
          replacement = getSubstitution(matched, S, position, captures, namedCaptures, replaceValue);
        }
        if (position >= nextSourcePosition) {
          accumulatedResult += stringSlice(S, nextSourcePosition, position) + replacement;
          nextSourcePosition = position + matched.length;
        }
      }

      return accumulatedResult + stringSlice(S, nextSourcePosition);
    }
  ];
}, REPLACE_BUGS, UNICODE_STRING_BUG || UNICODE_REMOVAL_BUG || STICKY_STRING_BUG, STICKY_REPLACE_BUG);
