'use strict';
/* eslint-disable regexp/no-empty-capturing-group, regexp/no-empty-group, regexp/no-lazy-ends -- testing */
/* eslint-disable regexp/no-useless-quantifier -- testing */
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var uncurryThisAccessor = require('../internals/function-uncurry-this-accessor');
var isObject = require('../internals/is-object');
var hasRegExpMatcher = require('../internals/regexp-has-matcher');
var classof = require('../internals/classof-raw');
var fails = require('../internals/fails');
var toLength = require('../internals/to-length');
var toString = require('../internals/to-string');
var regexpFlags = require('../internals/regexp-flags');
var getNativeSource = require('../internals/regexp-native-source');
var getRegExpSource = require('../internals/regexp-get-source');
var stickyHelpers = require('../internals/regexp-sticky-helpers');
var shared = require('../internals/shared');
var create = require('../internals/object-create');
var createProperty = require('../internals/create-property');
var getOwnPropertyDescriptorModule = require('../internals/object-get-own-property-descriptor');
var InternalStateModule = require('../internals/internal-state');
var UNSUPPORTED_DOT_ALL = require('../internals/regexp-unsupported-dot-all');
var UNSUPPORTED_NCG = require('../internals/regexp-unsupported-ncg');

var enforceInternalState = InternalStateModule.enforce;
var getInternalState = InternalStateModule.get;
var nativeReplace = shared('native-string-replace', String.prototype.replace);
var $TypeError = TypeError;
var min = Math.min;
var RegExpPrototype = RegExp.prototype;
var nativeExec = RegExpPrototype.exec;
var patchedExec = nativeExec;
var charAt = uncurryThis(''.charAt);
var indexOf = uncurryThis(''.indexOf);
var replace = uncurryThis(''.replace);
var stringSlice = uncurryThis(''.slice);

var UPDATES_LAST_INDEX_WRONG = (function () {
  var re1 = /a/;
  var re2 = /b*/g;
  call(nativeExec, re1, 'a');
  call(nativeExec, re2, 'a');
  return re1.lastIndex !== 0 || re2.lastIndex !== 0;
})();

var UNSUPPORTED_Y = stickyHelpers.BROKEN_CARET;

// nonparticipating capturing group, copied from es5-shim's String#split patch.
var NPCG_INCLUDED = /()??/.exec('')[1] !== undefined;

var PATCH = UPDATES_LAST_INDEX_WRONG || NPCG_INCLUDED || UNSUPPORTED_Y || UNSUPPORTED_DOT_ALL || UNSUPPORTED_NCG;

var setGroups = function (re, groups) {
  var object = re.groups = create(null);
  for (var i = 0; i < groups.length; i++) {
    var group = groups[i];
    var name = group[0];
    // Assignment to `__proto__` loses the capture in Safari <= 5.1, Chrome < 28 and NodeJS 0.10.
    // Chrome 25-27 also forbids redefining `__proto__`, so the capture is still lost there.
    if (name !== '__proto__' || !getOwnPropertyDescriptorModule.f(object, name)) {
      createProperty(object, name, re[group[1]]);
    }
  }
};

var nativeExecState = getInternalState(nativeExec);

// reuse an already-installed compatible core-js wrapper; upgrade an older core-js wrapper even if feature probes pass
if ((PATCH || nativeExecState.source) && !nativeExecState.patchedRegExpExec) {
  // In IE8 mode, es5-shim's `replace` calls `exec` again for optional groups.
  var FIX_NPCG = NPCG_INCLUDED && !fails(function () {
    var re = /a(b)?/;
    re.exec = function () { throw new $TypeError(); };
    call(nativeReplace, 'a', re, toString);
  });

  // V8 4.9-5.6 and Rhino 1.7.15-1.8.1 can skip ahead with `$`, Safari 10-11.0 with alternatives of different lengths.
  var BROKEN_STICKY_POSITION = !UNSUPPORTED_Y && fails(function () {
    var $RegExp = globalThis.RegExp;
    return call(nativeExec, $RegExp('$', 'y'), 'ab') !== null ||
      call(nativeExec, $RegExp('a|bc', 'y'), 'xa') !== null;
  });

  // V8 < 4.8, Firefox < 46, Safari < 14, IE, ChakraCore and Rhino 1.7-1.9 reject negative positions instead of starting at zero.
  var BROKEN_LAST_INDEX = fails(function () {
    var re = /a/g;
    re.lastIndex = -1;
    return !call(nativeExec, re, 'a');
  });
  // eslint-disable-next-line es/no-object-getprototypeof -- optional fast path for engines without native sticky matching
  var getPrototypeOf = stickyHelpers.UNSUPPORTED_Y && !getNativeSource && Object.getPrototypeOf;
  var getGlobal = BROKEN_LAST_INDEX && uncurryThisAccessor(RegExpPrototype, 'global', 'get');
  var getSticky = !stickyHelpers.MISSED_STICKY && uncurryThisAccessor(RegExpPrototype, 'sticky', 'get');

  var requireRegExp = function (re) {
    if (!(hasRegExpMatcher ? hasRegExpMatcher(re) : classof(re) === 'RegExp')) {
      throw new $TypeError('RegExp#exec called on incompatible receiver');
    }
  };

  // A sticky search needs a different anchor when it includes the preceding character.
  // Recheck the pattern and flags since RegExp#compile can change both in place.
  var getStickyCopy = function (re, state, flags, prev) {
    var source = getRegExpSource(re);
    var C = RegExp;
    var cache = state.stickyCopies;
    if (!cache || cache.source !== source || cache.flags !== flags || cache.C !== C) {
      cache = state.stickyCopies = { source: source, flags: flags, C: C };
    }
    var key = prev ? 'prefixed' : 'anchored';
    if (!cache[key]) {
      if (prev) source = '[\\s\\S](?:' + source + ')';
      // With m, ^ can scan ahead to the next line. Drop m when the pattern has no anchors.
      // Otherwise an empty alternative stops the search at once. A real prefixed match cannot be empty.
      if (~indexOf(flags, 'm') && !~indexOf(source, '^') && !~indexOf(source, '$')) flags = replace(flags, 'm', '');
      cache[key] = new C('^(?:' + source + ')' + (prev && ~indexOf(flags, 'm') ? '|' : ''), flags);
    }
    cache[key].lastIndex = 0;
    return cache[key];
  };

  // Keep the original RegExp receiver check across copies of core-js.
  shared('native-regexp-exec', nativeExec);
  // returns `false` (instead of `null`) when an unanchored search exhausted the remainder of the string
  var execInternal = function (re, string) {
    var str = toString(string);
    var state = getInternalState(re);
    var raw = state.raw;
    var result, reCopy, lastIndex, flags, prev;

    if (raw) {
      raw.lastIndex = re.lastIndex;
      result = execInternal(raw, str);
      // only a global or sticky regexp writes `lastIndex`, so a frozen one without these flags keeps working
      // the state covers UC Browser, where a working native `y` flag is not observable via `.sticky`
      if (raw.global || raw.sticky || state.sticky) re.lastIndex = raw.lastIndex;

      if (result && state.groups) setGroups(result, state.groups);

      return result;
    }

    // Skip the polyfilled sticky getter for local regexps. Other realms have their own internal state.
    var sticky = UNSUPPORTED_Y && (getPrototypeOf && getPrototypeOf(re) === RegExpPrototype ? state.sticky : re.sticky);
    var checkPosition = BROKEN_STICKY_POSITION && (getSticky ? getSticky(re) : re.sticky);
    var strCopy = str;

    if (sticky) {
      if (!state.sticky) requireRegExp(re);
      lastIndex = toLength(re.lastIndex);
      if (lastIndex > str.length) {
        re.lastIndex = 0;
        return null;
      }
      flags = replace(call(regexpFlags, re), 'y', '');
      if (indexOf(flags, 'g') === -1) flags += 'g';

      // Preserve the left context for ^, \b and \B without joining a new string at every position.
      if (lastIndex > 0) {
        prev = charAt(str, lastIndex - 1);
        // Keep a leading surrogate from pairing with the character at lastIndex under the u flag.
        strCopy = prev >= '\uD800' && prev <= '\uDBFF' ? ' ' + stringSlice(str, lastIndex) : stringSlice(str, lastIndex - 1);
      }
      reCopy = getStickyCopy(re, state, flags, prev);
    } else if (
      checkPosition || UPDATES_LAST_INDEX_WRONG ||
      BROKEN_LAST_INDEX && (!getGlobal || getGlobal(re) || !UNSUPPORTED_Y && getSticky && getSticky(re))
    ) {
      // Without a native flag getter, check the receiver before reading lastIndex or global.
      if (!getGlobal && BROKEN_LAST_INDEX && (getNativeSource || classof(re) !== 'RegExp')) requireRegExp(re);
      lastIndex = re.lastIndex;
      // V8 3.28 also throws on -0, and after a position above a small integer (0x3FFFFFFF on 32-bit) its optimized exec always throws.
      // Convert objects once, before the native exec reads lastIndex, and keep a position past the end small.
      // Always write a checked sticky position: V8 4.9-5.4 exec can ignore a failed write to a frozen regexp.
      var invalidPosition = typeof lastIndex != 'number' || !(lastIndex >= 0) || 1 / lastIndex < 0 || lastIndex > 0x3FFFFFFF;
      if (checkPosition || invalidPosition && BROKEN_LAST_INDEX && (getGlobal || re.global)) {
        re.lastIndex = lastIndex = min(toLength(lastIndex), str.length + 1);
      }
    }

    var match = call(nativeExec, sticky ? reCopy : re, strCopy);

    // Under `u`, a match can start before lastIndex if it points into a surrogate pair.
    if (checkPosition && match && match.index > lastIndex) {
      re.lastIndex = 0;
      return null;
    }
    if (sticky) {
      // Reject a later line at offset zero or the empty fallback at a positive offset.
      if (match && (match.index > 0 || prev && !match[0])) match = null;
      if (match) {
        match.input = str;
        match[0] = stringSlice(match[0], prev ? 1 : 0);
        match.index = lastIndex;
        re.lastIndex = lastIndex + match[0].length;
      } else re.lastIndex = 0;
    } else if (UPDATES_LAST_INDEX_WRONG && match) {
      re.lastIndex = re.global ? match.index + match[0].length : lastIndex;
    }
    if (FIX_NPCG && match && match.length > 1) {
      // The sticky copy always uses `g`, so its flags are never empty.
      reCopy = new RegExp('^' + getRegExpSource(re) + '$(?!\\s)', flags || call(regexpFlags, re));
      // Fix browsers whose `exec` methods don't consistently return `undefined`
      // for NPCG, like IE8. NOTE: This doesn't work for /(.?)?/
      call(nativeReplace, match[0], reCopy, function () {
        for (var i = 1; i < arguments.length - 2; i++) {
          if (arguments[i] === undefined) match[i] = undefined;
        }
      });
    }

    if (match && state.groups) setGroups(match, state.groups);

    return match || (UNSUPPORTED_Y && !sticky ? false : null);
  };
  patchedExec = function exec(string) {
    if (isObject(string)) requireRegExp(this);
    return execInternal(this, string) || null;
  };
  var execState = enforceInternalState(patchedExec);
  execState.patchedRegExpExec = execInternal;
  execState.skipsLastIndex = BROKEN_STICKY_POSITION;
}

module.exports = patchedExec;
