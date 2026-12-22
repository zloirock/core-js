'use strict';
/* eslint-disable es/no-string-prototype-matchall -- safe */
var $ = require('../internals/export');
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this-clause');
var createIteratorConstructor = require('../internals/iterator-create-constructor');
var createIterResultObject = require('../internals/create-iter-result-object');
var requireObjectCoercible = require('../internals/require-object-coercible');
var toLength = require('../internals/to-length');
var toString = require('../internals/to-string');
var normalizeStringArgument = require('../internals/normalize-string-argument');
var anObject = require('../internals/an-object');
var isObject = require('../internals/is-object');
var classof = require('../internals/classof-raw');
var isRegExp = require('../internals/is-regexp');
var getRegExpFlags = require('../internals/regexp-get-flags');
var getRegExpSource = require('../internals/regexp-get-source');
var getMethod = require('../internals/get-method');
var getPrototypeOf = require('../internals/object-get-prototype-of');
var defineBuiltIn = require('../internals/define-built-in');
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');
var speciesConstructor = require('../internals/species-constructor');
var advanceStringIndex = require('../internals/advance-string-index');
var regExpExec = require('../internals/regexp-exec-abstract');
var IteratorPrototype = require('../internals/iterators-core').IteratorPrototype;
var InternalStateModule = require('../internals/internal-state');
var IS_PURE = require('../internals/is-pure');

var MATCH = wellKnownSymbol('match');
var MATCH_ALL = wellKnownSymbol('matchAll');
var SPECIES = wellKnownSymbol('species');
var REGEXP_STRING = 'RegExp String';
var REGEXP_STRING_ITERATOR = REGEXP_STRING + ' Iterator';
var setInternalState = InternalStateModule.set;
var getInternalState = InternalStateModule.getterFor(REGEXP_STRING_ITERATOR);
// Keep minifiers from emitting a regexp literal with the `v` flag.
var $RegExp = globalThis.RegExp;
var RegExpPrototype = $RegExp.prototype;
var $TypeError = TypeError;
var stringIndexOf = uncurryThis(''.indexOf);
var nativeMatchAll = uncurryThis(''.matchAll);
var nativeRegExpMatchAll = RegExpPrototype[MATCH_ALL];
var BROKEN_SLOW_PATH = false;

// Hermes clones the native matcher directly, losing emulated groups and ignoring species.
// core-js < 3.49 repeats an empty Unicode match at the end of the string.
// Pass the Unicode flag via the receiver so the species can return an ES3 regexp.
var BROKEN_REGEXP_MATCH_ALL = nativeRegExpMatchAll && fails(function () {
  var receiver = { flags: 'gu', constructor: {} };
  var called = false;
  receiver.constructor[SPECIES] = function () {
    called = true;
    return /^/g;
  };
  var iterator = call(nativeRegExpMatchAll, receiver, '');
  if (!called || iterator.next().done || !iterator.next().done) return true;
  // Rhino 1.8.0-1.9.3 has no shared iterator prototype
  // https://github.com/mozilla/rhino/pull/2541
  if (!IS_PURE) try {
    var prototype = getPrototypeOf(iterator);
    if (classof(prototype) === REGEXP_STRING_ITERATOR && getPrototypeOf(prototype) === Object.prototype) {
      // eslint-disable-next-line es/no-object-setprototypeof -- safe
      Object.setPrototypeOf(prototype, IteratorPrototype);
    }
  } catch (error) { /* empty */ }
  // Safari 17 and Bun 0.6.0-1.1.4 split surrogate pairs with `v`. Firefox 116-131 repeats the first match.
  // https://bugs.webkit.org/show_bug.cgi?id=272274
  // https://bugzilla.mozilla.org/show_bug.cgi?id=1899413
  var re;
  try {
    re = $RegExp('(?:)', 'gv');
  } catch (error) { return false; }
  iterator = call(nativeRegExpMatchAll, re, '\uD83D\uDE00');
  if (iterator.next().done || iterator.next().value.index !== 2) return true;
  // Firefox 132-147 still ignores `v` on the slow path. Trigger it without changing RegExp.prototype.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=2008866
  re.exec = null;
  iterator = call(nativeRegExpMatchAll, re, '\uD83D\uDE00');
  BROKEN_SLOW_PATH = iterator.next().done || iterator.next().value.index !== 2;
});

// ES5 constructors reject flags when the pattern is a RegExp.
// ChakraCore (EdgeHTML) stringifies the RegExp when `@@match` is false.
var ES5RegExp = fails(function () {
  var re = /a/;
  re[MATCH] = false;
  return String(new RegExp(re, 'i')) !== '/a/i';
}) && RegExp;

// core-js 2 or a later wrapper around it can ignore @@matchAll and repeat empty matches.
var DELEGATES_TO_MATCH_ALL = !!nativeMatchAll && !fails(function () {
  var matcher = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  matcher[MATCH_ALL] = function () { return 1; };
  return nativeMatchAll('', matcher) !== 1;
});

var WORKS_WITH_NON_GLOBAL_REGEX = DELEGATES_TO_MATCH_ALL && !fails(function () {
  nativeMatchAll('a', /./);
});
// Replacing @@matchAll in Firefox would disable optimizations for other RegExp methods.
var REPLACE_NATIVE_MATCHER = BROKEN_SLOW_PATH || IS_PURE && BROKEN_REGEXP_MATCH_ALL;
var USE_NATIVE = WORKS_WITH_NON_GLOBAL_REGEX && !REPLACE_NATIVE_MATCHER;

// Rhino 1.8.0-1.8.1 ignores `Symbol.match` on ordinary objects.
var IGNORES_REGEX_LIKE = DELEGATES_TO_MATCH_ALL && !WORKS_WITH_NON_GLOBAL_REGEX && !fails(function () {
  var regExpLike = { flags: 'i' };
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  regExpLike[MATCH] = true;
  nativeMatchAll('a', regExpLike);
});

var $RegExpStringIterator = createIteratorConstructor(function RegExpStringIterator(regexp, string, $global, fullUnicode) {
  setInternalState(this, {
    type: REGEXP_STRING_ITERATOR,
    regexp: regexp,
    string: string,
    global: $global,
    unicode: fullUnicode
  });
}, REGEXP_STRING, function next() {
  var state = getInternalState(this);
  var R = state.regexp;
  var S = state.string;
  if (R === null) return createIterResultObject(undefined, true);
  var match = regExpExec(R, S);
  if (match === null) {
    state.regexp = state.string = null;
    return createIterResultObject(undefined, true);
  }
  if (state.global) {
    if (toString(match[0]) === '') R.lastIndex = advanceStringIndex(S, toLength(R.lastIndex), state.unicode);
    return createIterResultObject(match, false);
  }
  state.regexp = state.string = null;
  return createIterResultObject(match, false);
});

var $matchAll = function (string) {
  var R = anObject(this);
  var S = toString(string);
  var C = speciesConstructor(R, RegExp);
  var flags = toString(getRegExpFlags(R));
  var matcher = new C(
    C === ES5RegExp ? normalizeStringArgument(isRegExp(R) || classof(R) === 'RegExp' ? getRegExpSource(R) : R) : R,
    flags
  );
  var $global = !!~stringIndexOf(flags, 'g');
  var fullUnicode = !!~stringIndexOf(flags, 'u') || !!~stringIndexOf(flags, 'v');
  matcher.lastIndex = toLength(R.lastIndex);
  return new $RegExpStringIterator(matcher, S, $global, fullUnicode);
};

var FORCED = !DELEGATES_TO_MATCH_ALL || WORKS_WITH_NON_GLOBAL_REGEX || IGNORES_REGEX_LIKE || REPLACE_NATIVE_MATCHER;

// `String.prototype.matchAll` method
// https://tc39.es/ecma262/#sec-string.prototype.matchall
$({ target: 'String', proto: true, forced: FORCED }, {
  matchAll: function matchAll(regexp) {
    var O = requireObjectCoercible(this);
    var flags, S, matcher, rx;
    if (isObject(regexp)) {
      if (isRegExp(regexp)) {
        flags = toString(requireObjectCoercible(getRegExpFlags(regexp)));
        if (!~stringIndexOf(flags, 'g')) throw new $TypeError('`.matchAll` does not allow non-global regexes');
      }
      if (USE_NATIVE) return nativeMatchAll(O, regexp);
      matcher = getMethod(regexp, MATCH_ALL);
      // Respect custom matchers and explicitly disabled methods.
      if (IS_PURE && matcher === undefined && classof(regexp) === 'RegExp' && !(MATCH_ALL in regexp)
        || REPLACE_NATIVE_MATCHER && matcher === nativeRegExpMatchAll) matcher = $matchAll;
      if (matcher !== undefined) return call(matcher, regexp, O);
    } else if (USE_NATIVE) return nativeMatchAll(O, regexp);
    S = toString(O);
    rx = new RegExp(normalizeStringArgument(regexp), 'g');
    if (IS_PURE && !(MATCH_ALL in rx)) return call($matchAll, rx, S);
    matcher = rx[MATCH_ALL];
    return call(REPLACE_NATIVE_MATCHER && matcher === nativeRegExpMatchAll ? $matchAll : matcher, rx, S);
  }
});

if (!IS_PURE && (!nativeRegExpMatchAll || BROKEN_REGEXP_MATCH_ALL)) defineBuiltIn(RegExpPrototype, MATCH_ALL, $matchAll);
