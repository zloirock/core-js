'use strict';
var globalThis = require('../internals/global-this');
var apply = require('../internals/function-apply');
var uncurryThis = require('../internals/function-uncurry-this');
var hasOwn = require('../internals/has-own-property');
var isObject = require('../internals/is-object');
var defineProperty = require('../internals/object-define-property').f;
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var wellKnownSymbol = require('../internals/well-known-symbol');

// babel-minify and Closure Compiler can turn RegExp('(?:)', 'v') into /(?:)/v, a SyntaxError in engines without `v`.
var $RegExp = globalThis.RegExp;
var RegExpPrototype = $RegExp.prototype;
var defaultExec = RegExpPrototype.exec;
var SPLIT = wellKnownSymbol('split');
var replace = uncurryThis(''.replace);
var BROKEN = false;
var sourceGetter, unicodeSetsGetter;

// Firefox 116-149 ignores the `v` flag when advancing after an empty match before a surrogate pair:
// `split` splits the pair, and with `g` the methods never finish.
// https://bugzilla.mozilla.org/show_bug.cgi?id=2020772
try {
  sourceGetter = getOwnPropertyDescriptor(RegExpPrototype, 'source').get;
  unicodeSetsGetter = getOwnPropertyDescriptor(RegExpPrototype, 'unicodeSets').get;
  // Another copy of core-js could already fix `String#split`.
  BROKEN = apply(RegExpPrototype[SPLIT], new $RegExp('(?:)', 'v'), ['\uD83D\uDE00']).length !== 1;
} catch (error) { /* no native v flag */ }

module.exports = {
  BROKEN: BROKEN,
  // Replacing the broken methods of `RegExp.prototype` would slow down all regular expressions,
  // so pass the native string methods a safe copy, except for regexps with changed behavior.
  fix: function (it, SYMBOL) {
    if (BROKEN && isObject(it)) try {
      if (
        'lastIndex' in it && apply(unicodeSetsGetter, it, []) && !hasOwn(it, 'exec') && it.exec === defaultExec &&
        it.constructor === $RegExp && it[SYMBOL] === RegExpPrototype[SYMBOL] && !hasOwn(it, 'flags')
      ) {
        // The lookahead prevents matches inside surrogate pairs. Without `g`, the engine cannot step back to the pair start.
        if (SYMBOL === SPLIT) return new $RegExp('(?:' + apply(sourceGetter, it, []) + ')(?=[^]|$)', replace(it.flags, 'g', ''));
        if (it.global) {
          // Own `flags` disable the broken fast path. The slow path looks for `u` there, but still matches with `v`.
          var copy = defineProperty(new $RegExp(it), 'flags', { value: 'gu' });
          it.lastIndex = 0;
          return copy;
        }
      }
    } catch (error) { /* leave errors to the native method */ }
    return it;
  }
};
