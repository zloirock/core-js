'use strict';
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var fixRegExpWellKnownSymbolLogic = require('../internals/fix-regexp-well-known-symbol-logic');
var anObject = require('../internals/an-object');
var isObject = require('../internals/is-object');
var requireObjectCoercible = require('../internals/require-object-coercible');
var speciesConstructor = require('../internals/species-constructor');
var advanceStringIndex = require('../internals/advance-string-index');
var toLength = require('../internals/to-length');
var toString = require('../internals/to-string');
var getMethod = require('../internals/get-method');
var getRegExpFlags = require('../internals/regexp-get-flags');
var getRegExpSource = require('../internals/regexp-get-source');
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var getInternalState = require('../internals/internal-state').get;
// read the installed wrapper after `fix-regexp-well-known-symbol-logic` loads `es.regexp.exec`
var defaultExec = RegExp.prototype.exec;
var regExpExec = require('../internals/regexp-exec-abstract');
var stickyHelpers = require('../internals/regexp-sticky-helpers');
var fails = require('../internals/fails');

var isSharedLegacyExec = regExpExec.isSharedLegacyExec;
var UNSUPPORTED_Y = stickyHelpers.UNSUPPORTED_Y;
var MAX_UINT32 = 0xFFFFFFFF;
var min = Math.min;
var push = uncurryThis([].push);
var stringSlice = uncurryThis(''.slice);
var stringIndexOf = uncurryThis(''.indexOf);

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

var BUGGY = 'abbc'.split(/(b)*/)[1] === 'c' ||
  // eslint-disable-next-line regexp/no-empty-group -- required for testing
  'test'.split(/(?:)/, -1).length !== 4 ||
  'ab'.split(/(?:ab)*/).length !== 2 ||
  '.'.split(/(.?)(.?)/).length !== 4 ||
  // eslint-disable-next-line regexp/no-empty-capturing-group, regexp/no-empty-group -- required for testing
  '.'.split(/()()/).length > 1 ||
  ''.split(/.?/).length;

// @@split logic
fixRegExpWellKnownSymbolLogic('split', function (SPLIT, nativeSplit, _, nonDelegating) {
  var DefaultRegExp = RegExp;
  var RegExpPrototype = DefaultRegExp.prototype;
  var legacySplit = nonDelegating && !BUGGY && nativeSplit;
  var isDefaultRegExp = function (C) {
    if (C === DefaultRegExp) return true;
    var source = getInternalState(C).source;
    return typeof source == 'string' && !!~stringIndexOf(source, 'function RegExp(') && C.prototype === RegExpPrototype;
  };
  var hasDefaultProtoExec = function () {
    var currentExec = (getOwnPropertyDescriptor(RegExpPrototype, 'exec') || {}).value;
    return currentExec === defaultExec || isSharedLegacyExec(currentExec);
  };
  var internalSplit = '0'.split(undefined, 0).length ? function (separator, limit) {
    return separator === undefined && limit === 0 ? [] : call(nativeSplit, this, separator, limit);
  } : nativeSplit;

  return [
    // `String.prototype.split` method
    // https://tc39.es/ecma262/#sec-string.prototype.split
    function split(separator, limit) {
      var O = requireObjectCoercible(this);
      var splitter = isObject(separator) ? getMethod(separator, SPLIT) : undefined;
      return splitter !== undefined
        ? call(splitter, separator, O, limit)
        : call(internalSplit, toString(O), separator, limit);
    },
    // `RegExp.prototype[@@split]` method
    // https://tc39.es/ecma262/#sec-regexp.prototype-%symbol.split%
    function (string, limit) {
      var rx = anObject(this);
      var S = toString(string);
      var C = speciesConstructor(rx, RegExp);
      var flags = toString(getRegExpFlags(rx));
      var unicodeMatching = !!~stringIndexOf(flags, 'u') || !!~stringIndexOf(flags, 'v');
      var pattern = rx;
      if (UNSUPPORTED_Y) {
        pattern = getRegExpSource(rx);
        var yIndex = stringIndexOf(flags, 'y');
        // avoid emulated sticky slicing when split already searches globally; keep duplicate `y` so constructor throws
        if (~yIndex && !~stringIndexOf(flags, 'y', yIndex + 1)) {
          flags = stringSlice(flags, 0, yIndex) + stringSlice(flags, yIndex + 1);
        }
        if (!~stringIndexOf(flags, 'g')) flags += 'g';
      } else if (!~stringIndexOf(flags, 'y')) flags += 'y';
      var splitter = new C(pattern, flags);
      var lim = limit === undefined ? MAX_UINT32 : limit >>> 0;
      if (lim === 0) return [];
      // ES5 split can execute an ordinary copy directly. A custom species or exec needs the loop.
      if (
        UNSUPPORTED_Y && legacySplit && isDefaultRegExp(C) && typeof pattern == 'string' &&
        (limit === undefined || typeof limit == 'number') && !~stringIndexOf(flags, 's') &&
        hasDefaultProtoExec()
      ) {
        return call(legacySplit, S, splitter, lim);
      }
      if (S.length === 0) return regExpExec(splitter, S) === null ? [S] : [];
      var p = 0;
      var q = 0;
      var A = [];
      while (q < S.length) {
        splitter.lastIndex = q;
        var z = regExpExec(splitter, S, UNSUPPORTED_Y);
        var e, zIndex;
        if (z === false) break;
        if (z === null) {
          q = advanceStringIndex(S, q, unicodeMatching);
          continue;
        }
        if (UNSUPPORTED_Y && typeof (zIndex = z.index) == 'number' && zIndex !== q) {
          if (zIndex > q && zIndex % 1 === 0) {
            if (zIndex >= S.length) {
              splitter.lastIndex = 0;
              break;
            }
            // global search without `y` preserves the left context; use the match directly
            q = zIndex;
          } else {
            q = advanceStringIndex(S, q, unicodeMatching);
            continue;
          }
        }
        if ((e = min(toLength(splitter.lastIndex), S.length)) === p) {
          q = advanceStringIndex(S, q, unicodeMatching);
        } else {
          var part = stringSlice(S, p, q);
          // Rhino 1.8 loses these indices if they are updated after collecting the captures.
          q = p = e;
          push(A, part);
          if (A.length === lim) return A;
          for (var i = 1; i <= z.length - 1; i++) {
            push(A, z[i]);
            if (A.length === lim) return A;
          }
        }
      }
      push(A, stringSlice(S, p));
      return A;
    }
  ];
}, BUGGY || !SPLIT_WORKS_WITH_OVERWRITTEN_EXEC);
