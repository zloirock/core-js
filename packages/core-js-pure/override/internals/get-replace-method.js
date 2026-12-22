'use strict';
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var classof = require('../internals/classof-raw');
var isCallable = require('../internals/is-callable');
var toString = require('../internals/to-string');
var getMethod = require('../internals/get-method');
var getSubstitution = require('../internals/get-substitution');
var wellKnownSymbol = require('../internals/well-known-symbol');

var REPLACE = wellKnownSymbol('replace');
// Keep minifiers from emitting a regexp literal with a named group.
var $RegExp = globalThis.RegExp;
var nativeRegExpReplace = $RegExp.prototype[REPLACE];
var arraySlice = uncurryThis([].slice);
var indexOf = uncurryThis(''.indexOf);
var replace = uncurryThis(''.replace);

// IE <= 11 `String#replace` treats `$0` as `$&`. Safari 10-13.0 `RegExp#@@replace` drops references to missing captures.
// Safari 11.1-13.1 `RegExp#@@replace` ignores named groups, unlike `String#replace`.
// Look for these exact results since `RegExp#@@replace` can already be a custom method.
var UNSAFE_SUBSTITUTE, IGNORES_NAMED_GROUPS;
try {
  UNSAFE_SUBSTITUTE = nativeRegExpReplace
    ? call(nativeRegExpReplace, /./, 'a', '$0!') === '!' && '$'
    : replace('a', /./, '$0!') === 'a!' && '$0';
  IGNORES_NAMED_GROUPS = nativeRegExpReplace && call(nativeRegExpReplace, $RegExp('(?<a>.)'), 'a', '$<a>') === '$<a>';
} catch (error) { /* no named groups */ }

// Without a replacer, the method delegates to `String#replace`
var createRegExpReplacer = function (replacer) {
  return function (O, replaceValue) {
    var string = toString(O);
    if (!isCallable(replaceValue)) {
      var template = replaceValue = toString(replaceValue);
      // Without named groups, `String#replace` can lose the text before `$<`.
      // It also ignores `lastIndex` of non-global sticky regexps.
      if (
        IGNORES_NAMED_GROUPS && ~indexOf(template, '$<') &&
        ~indexOf(toString(this.source), '(?<') && this.global
      ) return replace(string, this, template);
      if (UNSAFE_SUBSTITUTE && ~indexOf(template, UNSAFE_SUBSTITUTE)) replaceValue = function (matched) {
        var end = arguments.length - 2;
        return getSubstitution(matched, string, arguments[end], arraySlice(arguments, 1, end), undefined, template);
      };
    }
    if (replacer !== undefined) return call(replacer, this, string, replaceValue);
    // Firefox < 34 and Safari 5.1 do not reset it. The conversions above can change the flags.
    if (!nativeRegExpReplace && this.lastIndex !== 0 && this.global) this.lastIndex = 0;
    return replace(string, this, replaceValue);
  };
};

var replaceNative = createRegExpReplacer(nativeRegExpReplace);
var replaceLegacy = createRegExpReplacer();

module.exports = function (it) {
  var replacer = getMethod(it, REPLACE);
  // RegExp.prototype can lack `@@replace` in old engines or another realm.
  if (replacer === undefined) return classof(it) === 'RegExp' && !(REPLACE in it) ? replaceLegacy : undefined;
  return replacer === nativeRegExpReplace ? replaceNative : replacer;
};
