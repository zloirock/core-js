'use strict';
var globalThis = require('../internals/global-this');
var apply = require('../internals/function-apply');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var fixRegExpWellKnownSymbolLogic = require('../internals/fix-regexp-well-known-symbol-logic');
var anObject = require('../internals/an-object');
var classof = require('../internals/classof-raw');
var isObject = require('../internals/is-object');
var isRegExp = require('../internals/is-regexp');
var normalizeStringArgument = require('../internals/normalize-string-argument');
var requireObjectCoercible = require('../internals/require-object-coercible');
var speciesConstructor = require('../internals/species-constructor');
var advanceStringIndex = require('../internals/advance-string-index');
var toLength = require('../internals/to-length');
var toString = require('../internals/to-string');
var getMethod = require('../internals/regexp-get-method');
var getPrototypeOf = require('../internals/object-get-prototype-of');
var hasOwn = require('../internals/has-own-property');
var wellKnownSymbol = require('../internals/well-known-symbol');
var getRegExpFlags = require('../internals/regexp-get-flags');
var getRegExpSource = require('../internals/regexp-get-source');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var getInternalState = require('../internals/internal-state').get;
// read the installed wrapper after `fix-regexp-well-known-symbol-logic` loads `es.regexp.exec`
var defaultExec = RegExp.prototype.exec;
var exec = require('../internals/regexp-exec');
var regExpExec = require('../internals/regexp-exec-abstract');
var unicodeSets = require('../internals/regexp-unicode-sets-advance');
var stickyHelpers = require('../internals/regexp-sticky-helpers');
var fails = require('../internals/fails');

var MATCH = wellKnownSymbol('match');
var isSharedLegacyExec = regExpExec.isSharedLegacyExec;
var UNSUPPORTED_Y = stickyHelpers.UNSUPPORTED_Y;
var fixUnicodeSets = unicodeSets.fix;
var execState = getInternalState(defaultExec);
// With `useNative`, RegExpExec can still substitute our exec for an older core-js wrapper.
if (isSharedLegacyExec(defaultExec, execState)) execState = getInternalState(exec);
var SKIPS_LAST_INDEX = execState.skipsLastIndex;
var MAX_UINT32 = 0xFFFFFFFF;
var min = Math.min;
var push = uncurryThis([].push);
var stringSlice = uncurryThis(''.slice);
var stringIndexOf = uncurryThis(''.indexOf);
// babel-minify and Closure Compiler can turn RegExp('(?:)', 'u') into /(?:)/u, a SyntaxError in engines without `u`.
var $RegExp = globalThis.RegExp;

// ES5 constructors reject flags when the pattern is a RegExp.
// ChakraCore (EdgeHTML) stringifies the RegExp when `@@match` is false.
var ES5RegExp = fails(function () {
  var re = /a/;
  re[MATCH] = false;
  return String(new RegExp(re, 'i')) !== '/a/i';
}) && RegExp;

// Chrome 51 has a buggy "split" implementation when RegExp#exec !== nativeExec
// Weex JS has frozen built-in prototypes, so use try / catch wrapper
var SPLIT_WORKS_WITH_OVERWRITTEN_EXEC = !fails(function () {
  // eslint-disable-next-line regexp/no-empty-group -- required for testing
  var re = /(?:)/;
  var originalExec = re.exec;
  re.exec = function () { return originalExec.apply(this, arguments); };
  var result = 'ab'.split(re);
  return result.length !== 2 || result[0] !== 'a' || result[1] !== 'b';
});

// eslint-disable-next-line unicorn/prefer-split-limit -- probe the native split bug without a limit
var BUGGY = 'abbc'.split(/(b)*/)[1] === 'c' ||
  // eslint-disable-next-line regexp/no-empty-group -- required for testing
  'test'.split(/(?:)/, -1).length !== 4 ||
  'ab'.split(/(?:ab)*/).length !== 2 ||
  '.'.split(/(.?)(.?)/).length !== 4 ||
  // eslint-disable-next-line regexp/no-empty-capturing-group, regexp/no-empty-group -- required for testing
  '.'.split(/()()/).length > 1 ||
  ''.split(/.?/).length;

// ChakraCore ignores the `u` flag in `AdvanceStringIndex` after an empty match
var BROKEN_UNICODE_ADVANCE = false;
// We already replace @@split in this case. Probing an older core-js split can
// loop on V8 5.1 when exec moves back to the start of the surrogate pair.
if (!SKIPS_LAST_INDEX) try {
  var unicodeRe = $RegExp('(?:)', 'u');
  BROKEN_UNICODE_ADVANCE = true;
  BROKEN_UNICODE_ADVANCE = '\uD83D\uDE00'.split(unicodeRe).length !== 1;
} catch (error) { /* empty */ }

// @@split logic
fixRegExpWellKnownSymbolLogic('split', function (SPLIT, nativeSplit, nativeRegExpSplit, nonDelegating, onlyStringForced) {
  var DefaultRegExp = RegExp;
  var RegExpPrototype = DefaultRegExp.prototype;
  var SPECIES = wellKnownSymbol('species');
  var speciesGetter = nativeRegExpSplit && !SKIPS_LAST_INDEX && (getOwnPropertyDescriptor(DefaultRegExp, SPECIES) || {}).get;
  var getGlobal = speciesGetter && uncurryThisAccessor(RegExpPrototype, 'global', 'get');
  var $nativeRegExpSplit = getGlobal && uncurryThis(nativeRegExpSplit);
  // Safari <= 8 adds an empty match at the end of the string.
  // https://bugs.webkit.org/show_bug.cgi?id=138129
  var legacySplit = UNSUPPORTED_Y && nonDelegating && !BUGGY && call(nativeSplit, 'a', /$/).length < 2 && function (S, splitter, lim) {
    // IE9-11 can add another substring when a capture reaches the limit.
    var result = call(nativeSplit, S, splitter, lim);
    if (result.length > lim) result.length = lim;
    return result;
  };
  // Only the native split, a broken sticky search and an exec other than our wrapper without y need the per-call check.
  var CHECK_ORDINARY = legacySplit || SKIPS_LAST_INDEX || UNSUPPORTED_Y && defaultExec !== exec;
  var isDefaultRegExp = function (C) {
    if (C === DefaultRegExp) return true;
    var source = getInternalState(C).source;
    return typeof source == 'string' && !!~stringIndexOf(source, 'function RegExp(') && C.prototype === RegExpPrototype;
  };
  var hasDefaultProtoExec = function () {
    var currentExec = (getOwnPropertyDescriptor(RegExpPrototype, 'exec') || {}).value;
    return currentExec === defaultExec || isSharedLegacyExec(currentExec);
  };
  return [
    // `String.prototype.split` method
    // https://tc39.es/ecma262/#sec-string.prototype.split
    function split(separator, limit) {
      var O = requireObjectCoercible(this);
      separator = fixUnicodeSets(separator, SPLIT);
      if (onlyStringForced) return apply(nativeSplit, O, [separator, limit]);
      var isObjectSeparator = isObject(separator);
      var splitter = isObjectSeparator ? getMethod(separator, SPLIT) : undefined;
      if (splitter !== undefined) return call(splitter, separator, O, limit);
      var S = toString(O);
      // IE8 mode swallows errors from limit.valueOf() and mishandles negative limits.
      var lim = limit === undefined ? undefined : limit >>> 0;
      if (separator === undefined) return lim === 0 ? [] : [S];
      return call(nativeSplit, S, toString(separator), lim);
    },
    // `RegExp.prototype[@@split]` method
    // https://tc39.es/ecma262/#sec-regexp.prototype-%symbol.split%
    function (string, limit) {
      var rx = anObject(this);
      var S = toString(string);
      // In JavaScriptCore, use the global getter to check for a RegExp without building its source string.
      // An object limit can change exec during coercion.
      if (
        getGlobal && !isObject(limit) && !fails(function () { return getGlobal(rx) === undefined; }) &&
        getPrototypeOf(rx) === RegExpPrototype && !hasOwn(rx, 'constructor') &&
        (getOwnPropertyDescriptor(RegExpPrototype, 'constructor') || {}).value === DefaultRegExp &&
        (getOwnPropertyDescriptor(DefaultRegExp, SPECIES) || {}).get === speciesGetter &&
        hasDefaultProtoExec()
      ) return $nativeRegExpSplit(rx, S, limit);
      var C = speciesConstructor(rx, RegExp);
      var flags = toString(getRegExpFlags(rx));
      var unicodeMatching = !!~stringIndexOf(flags, 'u') || !!~stringIndexOf(flags, 'v');
      var yIndex = stringIndexOf(flags, 'y');
      var pattern = C === ES5RegExp
        ? normalizeStringArgument(isRegExp(rx) || classof(rx) === 'RegExp' ? getRegExpSource(rx) : rx)
        : UNSUPPORTED_Y ? getRegExpSource(rx) : rx;
      var globalFlags = flags;
      if (UNSUPPORTED_Y || SKIPS_LAST_INDEX) {
        // Keep duplicate y flags so the constructor throws.
        if (~yIndex && !~stringIndexOf(flags, 'y', yIndex + 1)) {
          globalFlags = stringSlice(flags, 0, yIndex) + stringSlice(flags, yIndex + 1);
        }
        if (!~stringIndexOf(globalFlags, 'g')) globalFlags += 'g';
      }
      var splitter = new C(pattern, UNSUPPORTED_Y ? globalFlags : ~yIndex ? flags : flags + 'y');
      var lim = limit === undefined ? MAX_UINT32 : limit >>> 0;
      if (lim === 0) return [];
      // A custom species or exec needs the loop. Check exec after construction and limit coercion.
      var ordinary = CHECK_ORDINARY && isDefaultRegExp(C) && hasDefaultProtoExec();
      // ES5 split can execute an ordinary copy directly.
      if (
        legacySplit && ordinary && typeof pattern == 'string' &&
        (limit === undefined || typeof limit == 'number') && !~stringIndexOf(flags, 's') &&
        !(BROKEN_UNICODE_ADVANCE && unicodeMatching)
      ) return legacySplit(S, splitter, lim);
      if (S.length === 0) return regExpExec(splitter, S) === null ? [S] : [];
      // A broken sticky search can scan the whole suffix at each position.
      // With gu, V8 and Safari can split a surrogate pair.
      var searcher = SKIPS_LAST_INDEX && !unicodeMatching && ordinary && new C(getRegExpSource(splitter), globalFlags);
      var p = 0;
      var q = 0;
      var A = [];
      while (q < S.length) {
        if (searcher) {
          // Safari 10-11.0 can choose a different alternative with g. Use only its position.
          searcher.lastIndex = q;
          var next = regExpExec(searcher, S);
          if (!next || (q = next.index) >= S.length) break;
        }
        splitter.lastIndex = q;
        var z = regExpExec(splitter, S, UNSUPPORTED_Y);
        var e, zIndex;
        // The native exec, kept by the configurator, ends a search without y with null.
        if (z === false || UNSUPPORTED_Y && ordinary && z === null) break;
        if (z === null || (UNSUPPORTED_Y && typeof (zIndex = z.index) == 'number' && (zIndex < q || zIndex % 1 !== 0))) {
          q = advanceStringIndex(S, q, unicodeMatching);
          continue;
        }
        if (UNSUPPORTED_Y && typeof zIndex == 'number') {
          if (zIndex >= S.length) {
            splitter.lastIndex = 0;
            break;
          }
          // Global search without y preserves the left context.
          q = zIndex;
        }
        if ((e = min(toLength(splitter.lastIndex), S.length)) === p) {
          q = advanceStringIndex(S, q, unicodeMatching);
        } else {
          push(A, stringSlice(S, p, q));
          // Rhino 1.8 loses these indices if they are updated after collecting the captures.
          q = p = e;
          if (A.length === lim) return A;
          for (var i = 1, resultLength = toLength(z.length); i < resultLength; i++) {
            push(A, z[i]);
            if (A.length === lim) return A;
          }
        }
      }
      push(A, stringSlice(S, p));
      return A;
    }
  ];
}, BUGGY || !SPLIT_WORKS_WITH_OVERWRITTEN_EXEC || BROKEN_UNICODE_ADVANCE, unicodeSets.BROKEN, SKIPS_LAST_INDEX);
