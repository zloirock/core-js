'use strict';
var call = require('../internals/function-call');
var fixRegExpWellKnownSymbolLogic = require('../internals/fix-regexp-well-known-symbol-logic');
var anObject = require('../internals/an-object');
var isObject = require('../internals/is-object');
var requireObjectCoercible = require('../internals/require-object-coercible');
var sameValue = require('../internals/same-value');
var toString = require('../internals/to-string');
var normalizeStringArgument = require('../internals/normalize-string-argument');
var getMethod = require('../internals/regexp-get-method');
var regExpExec = require('../internals/regexp-exec-abstract');
var defineProperty = require('../internals/object-define-property').f;
var fails = require('../internals/fails');
var wellKnownSymbol = require('../internals/well-known-symbol');

var SEARCH = wellKnownSymbol('search');

// Safari 11-13, Rhino 1.9.0-1.9.3 and V8 5.5 treat `-0` as `+0`.
// https://bugs.webkit.org/show_bug.cgi?id=173226
// https://github.com/mozilla/rhino/blob/0af1528cc32fe3b623f279b07107f4896508ebd6/tests/testsrc/test262.properties#L1675-L1678
// https://github.com/v8/v8/commit/534222d1176a
// V8 RegExp tracker: https://issues.chromium.org/issues/41480605
var BROKEN_LAST_INDEX = fails(function () {
  var re = /a/;
  var search = re[SEARCH];
  var seen;
  if (!search) return false;
  re.lastIndex = -0;
  re.exec = function () {
    seen = this.lastIndex;
    return null;
  };
  // A miss in native @@search crashes Rhino 1.7.13, even inside try/catch.
  // https://github.com/mozilla/rhino/pull/927
  call(search, re, 'a');
  if (1 / seen !== Infinity || 1 / re.lastIndex !== -Infinity) return true;
  // Safari 10.0-10.1, FF 49-54, Hermes, V8 5.1-5.4 and ChakraCore write even if lastIndex stays at +0.
  // https://bugs.webkit.org/show_bug.cgi?id=173227
  // https://bugzilla.mozilla.org/show_bug.cgi?id=1317397
  // https://github.com/meta/hermes/blob/a16ff0731543/utils/testsuite/testsuite_skiplist.py#L816-L817
  // https://github.com/meta/hermes/issues/2143 (withdrawn by the reporter)
  // https://github.com/chakra-core/ChakraCore/issues/6612
  re.lastIndex = 0;
  defineProperty(re, 'lastIndex', { writable: false });
  call(search, re, 'a');
  // Safari < 26.0, Bun < 1.2.18 and V8 5.0-5.5 fail to throw on read-only -0.
  // https://bugs.webkit.org/show_bug.cgi?id=288832
  // Non-strict writes in V8 native scripts: https://issues.chromium.org/issues/42207853
  // ChakraCore ignores writable: false, so it also fails this check.
  // https://github.com/chakra-core/ChakraCore/issues/238
  var frozen = /a/;
  frozen.lastIndex = -0;
  defineProperty(frozen, 'lastIndex', { writable: false });
  return !fails(function () {
    call(search, frozen, 'a');
  });
});

// @@search logic
fixRegExpWellKnownSymbolLogic('search', function () {
  return [
    // `String.prototype.search` method
    // https://tc39.es/ecma262/#sec-string.prototype.search
    function search(regexp) {
      var O = requireObjectCoercible(this);
      var searcher = isObject(regexp) ? getMethod(regexp, SEARCH) : undefined;
      if (searcher !== undefined) return call(searcher, regexp, O);
      var S = toString(O);
      return new RegExp(normalizeStringArgument(regexp))[SEARCH](S);
    },
    // `RegExp.prototype[@@search]` method
    // https://tc39.es/ecma262/#sec-regexp.prototype-%symbol.search%
    function (string) {
      var rx = anObject(this);
      var S = toString(string);
      var previousLastIndex = rx.lastIndex;
      if (!sameValue(previousLastIndex, 0)) rx.lastIndex = 0;
      var result = regExpExec(rx, S);
      if (!sameValue(rx.lastIndex, previousLastIndex)) rx.lastIndex = previousLastIndex;
      return result === null ? -1 : result.index;
    }
  ];
}, false, false, BROKEN_LAST_INDEX);
