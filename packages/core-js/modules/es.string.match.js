'use strict';
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var fixRegExpWellKnownSymbolLogic = require('../internals/fix-regexp-well-known-symbol-logic');
var anObject = require('../internals/an-object');
var isObject = require('../internals/is-object');
var toLength = require('../internals/to-length');
var toString = require('../internals/to-string');
var normalizeStringArgument = require('../internals/normalize-string-argument');
var requireObjectCoercible = require('../internals/require-object-coercible');
var getMethod = require('../internals/regexp-get-method');
var advanceStringIndex = require('../internals/advance-string-index');
var getRegExpFlags = require('../internals/regexp-get-flags');
var regExpExec = require('../internals/regexp-exec-abstract');

var stringIndexOf = uncurryThis(''.indexOf);
// babel-minify and Closure Compiler can turn RegExp('(?=.)', 'gu') into /(?=.)/gu, a SyntaxError in engines without `u`.
var $RegExp = globalThis.RegExp;

// ChakraCore ignores the `u` flag in `AdvanceStringIndex` after an empty match
// Avoid an empty match at the end of the string. Older core-js polyfills can loop there.
var BROKEN_UNICODE_ADVANCE = false;
try {
  var unicodeRe = $RegExp('(?=.)', 'gu');
  BROKEN_UNICODE_ADVANCE = true;
  // eslint-disable-next-line regexp/prefer-regexp-exec -- required for testing
  BROKEN_UNICODE_ADVANCE = '\uD83D\uDE00'.match(unicodeRe).length !== 1;
  // core-js < 3.49 can loop on an empty Unicode match at the end after another copy
  // replaces `exec`. Stop on the second call even if lastIndex did not advance.
  if (!BROKEN_UNICODE_ADVANCE) {
    var calls = 0;
    unicodeRe.exec = function () {
      if (!calls++) return [''];
      BROKEN_UNICODE_ADVANCE = this.lastIndex === 0;
      return null;
    };
    // eslint-disable-next-line regexp/prefer-regexp-exec -- required for testing
    ''.match(unicodeRe);
  }
} catch (error) { /* empty */ }

// @@match logic
fixRegExpWellKnownSymbolLogic('match', function (MATCH, nativeMatch, maybeCallNative) {
  return [
    // `String.prototype.match` method
    // https://tc39.es/ecma262/#sec-string.prototype.match
    function match(regexp) {
      var O = requireObjectCoercible(this);
      var matcher = isObject(regexp) ? getMethod(regexp, MATCH) : undefined;
      if (matcher !== undefined) return call(matcher, regexp, O);
      var S = toString(O);
      return new RegExp(normalizeStringArgument(regexp))[MATCH](S);
    },
    // `RegExp.prototype[@@match]` method
    // https://tc39.es/ecma262/#sec-regexp.prototype-%symbol.match%
    function (string) {
      var rx = anObject(this);
      var S = toString(string);
      // On ChakraCore the fast path would add an extra `exec` lookup even without `u`.
      if (!BROKEN_UNICODE_ADVANCE) {
        var res = maybeCallNative(nativeMatch, rx, S);
        if (res.done) return res.value;
      }

      var flags = toString(getRegExpFlags(rx));
      if (!~stringIndexOf(flags, 'g')) return regExpExec(rx, S);

      var fullUnicode = !!~stringIndexOf(flags, 'u') || !!~stringIndexOf(flags, 'v');
      rx.lastIndex = 0;
      var A = [];
      var n = 0;
      var result;
      while ((result = regExpExec(rx, S)) !== null) {
        var matchStr = toString(result[0]);
        A[n] = matchStr;
        if (matchStr === '') rx.lastIndex = advanceStringIndex(S, toLength(rx.lastIndex), fullUnicode);
        n++;
      }
      return n === 0 ? null : A;
    }
  ];
}, BROKEN_UNICODE_ADVANCE);
