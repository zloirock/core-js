'use strict';
/* eslint-disable es/no-string-prototype-matchall -- safe */
var $ = require('../internals/export');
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
var defineBuiltIn = require('../internals/define-built-in');
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');
var speciesConstructor = require('../internals/species-constructor');
var advanceStringIndex = require('../internals/advance-string-index');
var regExpExec = require('../internals/regexp-exec-abstract');
var InternalStateModule = require('../internals/internal-state');
var IS_PURE = require('../internals/is-pure');

var MATCH = wellKnownSymbol('match');
var MATCH_ALL = wellKnownSymbol('matchAll');
var SPECIES = wellKnownSymbol('species');
var REGEXP_STRING = 'RegExp String';
var REGEXP_STRING_ITERATOR = REGEXP_STRING + ' Iterator';
var setInternalState = InternalStateModule.set;
var getInternalState = InternalStateModule.getterFor(REGEXP_STRING_ITERATOR);
var RegExpPrototype = RegExp.prototype;
var $TypeError = TypeError;
var stringIndexOf = uncurryThis(''.indexOf);
var nativeMatchAll = uncurryThis(''.matchAll);
var nativeRegExpMatchAll = RegExpPrototype[MATCH_ALL];

// Hermes clones the native matcher directly, losing emulated groups and ignoring species.
var IGNORES_SPECIES = nativeRegExpMatchAll && fails(function () {
  var receiver = { flags: 'g', constructor: {} };
  var called = false;
  receiver.constructor[SPECIES] = function () {
    called = true;
    return /a/g;
  };
  call(nativeRegExpMatchAll, receiver, '');
  return !called;
});

// ES5 constructors reject flags when the pattern is a RegExp.
// ChakraCore (EdgeHTML) stringifies the RegExp when `@@match` is false.
var ES5RegExp = fails(function () {
  var re = /a/;
  re[MATCH] = false;
  return String(new RegExp(re, 'i')) !== '/a/i';
}) && RegExp;

var WORKS_WITH_NON_GLOBAL_REGEX = !!nativeMatchAll && !fails(function () {
  nativeMatchAll('a', /./);
});
var USE_NATIVE = WORKS_WITH_NON_GLOBAL_REGEX && !(IS_PURE && IGNORES_SPECIES);

// Rhino 1.8.0-1.8.1 ignores `Symbol.match` on ordinary objects.
var IGNORES_REGEX_LIKE = !!nativeMatchAll && !WORKS_WITH_NON_GLOBAL_REGEX && !fails(function () {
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

// `String.prototype.matchAll` method
// https://tc39.es/ecma262/#sec-string.prototype.matchall
$({ target: 'String', proto: true, forced: WORKS_WITH_NON_GLOBAL_REGEX || IGNORES_REGEX_LIKE || IS_PURE && IGNORES_SPECIES }, {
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
      // Pure does not install `@@matchAll`. Only supply it if the key is absent.
      if (IS_PURE && (matcher === undefined && classof(regexp) === 'RegExp' && !(MATCH_ALL in regexp)
        || IGNORES_SPECIES && matcher === nativeRegExpMatchAll)) matcher = $matchAll;
      if (matcher !== undefined) return call(matcher, regexp, O);
    } else if (USE_NATIVE) return nativeMatchAll(O, regexp);
    S = toString(O);
    rx = new RegExp(normalizeStringArgument(regexp), 'g');
    return IS_PURE ? call($matchAll, rx, S) : rx[MATCH_ALL](S);
  }
});

if (!IS_PURE && (!nativeRegExpMatchAll || IGNORES_SPECIES)) defineBuiltIn(RegExpPrototype, MATCH_ALL, $matchAll);
