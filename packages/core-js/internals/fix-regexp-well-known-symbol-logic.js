'use strict';
// TODO: Remove from `core-js@4` since it's moved to entry points
require('../modules/es.regexp.exec');
var call = require('../internals/function-call');
var defineBuiltIn = require('../internals/define-built-in');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var hasOwn = require('../internals/has-own-property');
var hasInternalState = require('../internals/internal-state').has;
var isSharedLegacyExec = require('../internals/regexp-exec-abstract').isSharedLegacyExec;
var UNSUPPORTED_Y = require('../internals/regexp-sticky-helpers').UNSUPPORTED_Y;
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');

var SPECIES = wellKnownSymbol('species');
var RegExpPrototype = RegExp.prototype;
// read the installed wrapper after `es.regexp.exec` so a pre-cached `internals/regexp-exec` does not diverge
var regexpExec = RegExpPrototype.exec;

// Firefox 49-52 accepts a symbol in the RegExpCreate fallback of match and search.
// eslint-disable-next-line unicorn/consistent-function-style -- Babel reads the typeof directive on declarations
function hasCorrectSymbolFallback(method, symbol) {
  '@babel/helpers - typeof';
  if (typeof symbol != 'symbol') return true;
  try {
    ''[method](symbol);
  } catch (error) {
    return error instanceof TypeError;
  }
  return false;
}

module.exports = function (KEY, exec, FORCED, STRING_FORCED, REGEXP_FORCED) {
  var SYMBOL = wellKnownSymbol(KEY);

  var DELEGATES_TO_SYMBOL = !fails(function () {
    // String methods call symbol-named RegExp methods
    var O = {};
    // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
    O[SYMBOL] = function () { return 7; };
    return ''[KEY](O) !== 7;
  });

  var DELEGATES_TO_EXEC = DELEGATES_TO_SYMBOL && !fails(function () {
    // Symbol-named RegExp methods call .exec
    var execCalled = false;
    var lengthReads = 0;
    var re = /a/;

    if (KEY === 'split') {
      // We can't use real regex here since it causes deoptimization
      // and serious performance degradation in V8
      // https://github.com/zloirock/core-js/issues/306
      // RegExp[@@split] doesn't call the regex's exec method, but first creates
      // a new one. We need to return the patched regex when creating the new one.
      var constructor = {};
      // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
      constructor[SPECIES] = function () { return re; };
      re = { constructor: constructor, flags: '' };
      // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
      re[SYMBOL] = /./[SYMBOL];
    }

    re.exec = function () {
      execCalled = true;
      if (KEY === 'split') {
        re.lastIndex = 1;
        return { length: { valueOf: function () { return ++lengthReads === 1 ? 2 : 1; } } };
      }
      return null;
    };

    re[SYMBOL](KEY === 'split' ? 'a' : '');
    // JavaScriptCore can read or convert the length of a custom split match twice.
    // https://bugs.webkit.org/show_bug.cgi?id=305277
    if (lengthReads > 1) REGEXP_FORCED = true;
    return !execCalled;
  });

  FORCED = !DELEGATES_TO_SYMBOL || !DELEGATES_TO_EXEC || FORCED;

  // V8 5.0-6.3 (match, search), V8 5.0-5.9 (split, replace), Firefox 49 (search, split, replace),
  // and Safari 10-13 (replace) call `null` well-known symbol methods instead of treating them as `undefined`.
  var NULL_METHOD_BUG = !FORCED && fails(function () {
    var O = {};
    // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
    O[SYMBOL] = null;
    ''[KEY](O);
  });

  var SYMBOL_FALLBACK_BUG = !FORCED && (KEY === 'match' || KEY === 'search') && !hasCorrectSymbolFallback(KEY, SYMBOL);

  var REPLACE_STRING = FORCED || STRING_FORCED || NULL_METHOD_BUG || SYMBOL_FALLBACK_BUG;
  var REPLACE_REGEXP = FORCED || REGEXP_FORCED;

  if (REPLACE_STRING || REPLACE_REGEXP) {
    var nativeRegExpMethod = /./[SYMBOL];
    var maybeCallNative = function (nativeMethod, regexp, str, arg2) {
      var $exec = regexp.exec;
      if (DELEGATES_TO_EXEC) {
        // The native String method would delegate back to this polyfill.
        if ($exec === regexpExec || $exec === RegExpPrototype.exec) {
          return { done: true, value: call(nativeRegExpMethod, regexp, str, arg2) };
        }
      } else if (
        ($exec === regexpExec || (isSharedLegacyExec($exec) && !hasOwn(regexp, 'exec'))) &&
        !hasInternalState(regexp) &&
        (UNSUPPORTED_Y || !regexp.sticky)
      ) {
        // a native method that skips `exec` runs the engine matcher, so a regexp with the state of the emulated
        // `dotAll`, `sticky` or named groups, a patched `RegExp.prototype.exec` and a native sticky regexp,
        // whose `lastIndex` old engines ignore here, take the full path; an inherited older core-js wrapper
        // with shared `internal-state` keeps the fast path for plain regexps
        var value = DELEGATES_TO_SYMBOL ? call(nativeRegExpMethod, regexp, str, arg2) : call(nativeMethod, str, regexp, arg2);
        // Firefox < 34, Safari 5.1 and IE8 do not reset it.
        if (!DELEGATES_TO_SYMBOL && regexp.lastIndex !== 0 && regexp.global) regexp.lastIndex = 0;
        return { done: true, value: value };
      }
      return { done: false };
    };
    // Split checks the species constructor and the splitter's exec instead of the original regexp's exec.
    var methods = exec(
      SYMBOL,
      ''[KEY],
      KEY === 'split' ? !FORCED && REGEXP_FORCED && nativeRegExpMethod : maybeCallNative,
      !DELEGATES_TO_SYMBOL,
      !REPLACE_REGEXP && !NULL_METHOD_BUG && !SYMBOL_FALLBACK_BUG,
      DELEGATES_TO_EXEC
    );

    // Keep the working half of the protocol when only one method is broken.
    if (REPLACE_STRING) defineBuiltIn(String.prototype, KEY, methods[0]);
    if (REPLACE_REGEXP) defineBuiltIn(RegExpPrototype, SYMBOL, methods[1], {
      // In Rhino 1.7.13-1.9.3, redefining a symbol method with defineProperty can prevent later assignments.
      unsafe: REGEXP_FORCED && (getOwnPropertyDescriptor(RegExpPrototype, SYMBOL) || {}).writable
    });
  }
};
