'use strict';
/* eslint-disable regexp/no-empty-capturing-group, regexp/no-empty-group, regexp/no-lazy-ends -- testing */
/* eslint-disable regexp/no-useless-quantifier -- testing */
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var toString = require('../internals/to-string');
var regexpFlags = require('../internals/regexp-flags');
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
var nativeExec = RegExp.prototype.exec;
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
  // Keep the original RegExp receiver check across copies of core-js.
  shared('native-regexp-exec', nativeExec);
  // returns `false` (instead of `null`) when an unanchored search exhausted the remainder of the string
  var execInternal = function (re, string) {
    var state = getInternalState(re);
    var str = toString(string);
    var raw = state.raw;
    var result, reCopy, lastIndex;

    if (raw) {
      raw.lastIndex = re.lastIndex;
      result = execInternal(raw, str);
      // only a global or sticky regexp writes `lastIndex`, so a frozen one without these flags keeps working
      // the state covers UC Browser, where a working native `y` flag is not observable via `.sticky`
      if (raw.global || raw.sticky || state.sticky) re.lastIndex = raw.lastIndex;

      if (result && state.groups) setGroups(result, state.groups);

      return result;
    }

    var groups = state.groups;
    var sticky = UNSUPPORTED_Y && re.sticky;
    var flags = call(regexpFlags, re);
    var source;
    var charsAdded = 0;
    var strCopy = str;

    if (sticky || NPCG_INCLUDED) source = getRegExpSource(re);
    if (sticky) {
      if (re.lastIndex > str.length) {
        re.lastIndex = 0;
        return null;
      }
      flags = replace(flags, 'y', '');
      if (indexOf(flags, 'g') === -1) {
        flags += 'g';
      }

      strCopy = stringSlice(str, re.lastIndex);
      // the previous character keeps the left context of the position for `^`, `\b` and `\B`
      if (re.lastIndex > 0) {
        var prev = charAt(str, re.lastIndex - 1);
        source = '[\\s\\S](?:' + source + ')';
        // replace a leading surrogate so it does not pair with a trailing one at `lastIndex` under the `u` flag
        strCopy = (prev >= '\uD800' && prev <= '\uDBFF' ? ' ' : prev) + strCopy;
        charsAdded++;
      }
      // ^(? + rx + ) is needed, in combination with some str slicing, to
      // simulate the 'y' flag.
      reCopy = new RegExp('^(?:' + source + ')', flags);
    }

    if (NPCG_INCLUDED) {
      reCopy = new RegExp('^' + source + '$(?!\\s)', flags);
    }
    if (UPDATES_LAST_INDEX_WRONG) lastIndex = re.lastIndex;

    var match = call(nativeExec, sticky ? reCopy : re, strCopy);

    if (sticky) {
      // with the `m` flag, the leading `^` matches also at the start of later lines
      if (match && match.index > 0) match = null;
      if (match) {
        match.input = str;
        match[0] = stringSlice(match[0], charsAdded);
        match.index = re.lastIndex;
        re.lastIndex += match[0].length;
      } else re.lastIndex = 0;
    } else if (UPDATES_LAST_INDEX_WRONG && match) {
      re.lastIndex = re.global ? match.index + match[0].length : lastIndex;
    }
    if (NPCG_INCLUDED && match && match.length > 1) {
      // Fix browsers whose `exec` methods don't consistently return `undefined`
      // for NPCG, like IE8. NOTE: This doesn't work for /(.?)?/
      call(nativeReplace, match[0], reCopy, function () {
        for (var i = 1; i < arguments.length - 2; i++) {
          if (arguments[i] === undefined) match[i] = undefined;
        }
      });
    }

    if (match && groups) setGroups(match, groups);

    return match || (UNSUPPORTED_Y && !sticky ? false : null);
  };
  patchedExec = function exec(string) {
    return execInternal(this, string) || null;
  };
  enforceInternalState(patchedExec).patchedRegExpExec = execInternal;
}

module.exports = patchedExec;
