import {
  BUN_VERSION,
  FIREFOX_FUNCTIONAL_REPLACE_UNICODE_SETS_BUG,
  FIREFOX_REPLACE_UNICODE_SETS_BUG,
  STRICT_CALL,
  V8_REPLACE_UNICODE_SETS_BUG,
} from '../helpers/constants.js';

import Symbol from 'core-js-pure/es/symbol';
import replaceAll from 'core-js-pure/es/string/replace-all';

QUnit.test('String#replaceAll', assert => {
  assert.isFunction(replaceAll);
  assert.same(replaceAll('q=query+string+parameters', '+', ' '), 'q=query string parameters');
  assert.same(replaceAll('foo', 'o', {}), 'f[object Object][object Object]');
  assert.same(replaceAll('[object Object]x[object Object]', {}, 'y'), 'yxy');
  assert.same(replaceAll({}, 'bject', 'lolo'), '[ololo Ololo]');
  assert.same(replaceAll('aba', 'b', (search, i, string) => {
    assert.same(search, 'b', '`search` is `b`');
    assert.same(i, 1, '`i` is 1');
    assert.same(string, 'aba', '`string` is `aba`');
    return 'c';
  }), 'aca');
  const searcher = {
    [Symbol.replace](O, replaceValue) {
      assert.same(this, searcher, '`this` is `searcher`');
      assert.same(String(O), 'aba', '`O` is `aba`');
      assert.same(String(replaceValue), 'c', '`replaceValue` is `c`');
      return 'foo';
    },
  };
  assert.same(replaceAll('aba', searcher, 'c'), 'foo');
  assert.same(replaceAll('aba', 'b'), 'aundefineda');
  assert.same(replaceAll('xxx', '', '_'), '_x_x_x_');
  assert.same(replaceAll('121314', '1', '$$'), '$2$3$4', '$$');
  assert.same(replaceAll('121314', '1', '$&'), '121314', '$&');
  assert.same(replaceAll('121314', '1', '$`'), '212312134', '$`');
  assert.same(replaceAll('121314', '1', "$'"), '213142314344', "$'");

  const symbol = Symbol('replaceAll test');
  assert.throws(() => replaceAll(symbol, 'a', 'b'), 'throws on symbol context');
  assert.throws(() => replaceAll('a', symbol, 'b'), 'throws on symbol argument 1');
  assert.throws(() => replaceAll('a', 'b', symbol), 'throws on symbol argument 2');

  if (STRICT_CALL) {
    assert.throws(() => replaceAll(null, 'a', 'b'), TypeError);
    assert.throws(() => replaceAll(undefined, 'a', 'b'), TypeError);
  }

  assert.throws(() => replaceAll('b.b.b.b.b', /\./, 'a'), TypeError);
  assert.same(replaceAll('b.b.b.b.b', /\./g, 'a'), 'babababab');
  // Rhino 1.7.15-1.8.1 ignores `Symbol.match` on ordinary objects.
  const nonGlobalLike = {
    [Symbol.match]: true,
    flags: 'i',
    [Symbol.replace]() { assert.avoid(); },
  };
  assert.throws(() => replaceAll('aba', nonGlobalLike, 'c'), TypeError, 'non-global regex-like throws');
  const nullFlagsLike = { [Symbol.match]: true, flags: null };
  assert.throws(() => replaceAll('aba', nullFlagsLike, 'c'), TypeError, 'regex-like with null flags throws');
  const globalLike = { [Symbol.match]: true, flags: 'g', toString() { return 'a'; } };
  assert.same(replaceAll('aaa', globalLike, 'x'), 'xxx', 'global regex-like without @@replace replaces all');
  // Without native `@@replace` (IE, Node < 6, Rhino < 1.9), pure treated these regexps as strings.
  const nonGlobal = /a/;
  nonGlobal[Symbol.match] = false;
  assert.same(replaceAll('aba', nonGlobal, 'x'), 'xba', 'false @@match skips the global flag check');
  nonGlobal[Symbol.replace] = null;
  assert.same(replaceAll('a:/a/:/a/', nonGlobal, '!'), 'a:!:!', 'all literal matches with false @@match and null @@replace');
  const globalRe = /a/g;
  globalRe[Symbol.match] = false;
  assert.same(replaceAll('aba', globalRe, 'x'), 'xbx', 'false @@match preserves global replacement');
  // The pure polyfill fell back to replace even with a disabled `@@replace`.
  const maskedRe = /a/g;
  maskedRe[Symbol.replace] = null;
  assert.same(replaceAll('a:/a/g:/a/g', maskedRe, '!'), 'a:!:!', 'regexp with null @@replace coerces to literal string');
  maskedRe[Symbol.match] = false;
  assert.same(replaceAll('a:/a/g:/a/g', maskedRe, '!'), 'a:!:!', 'regexp with false @@match and null @@replace coerces to literal string');
  // JSC before Safari 16.5 / Bun 0.7.1 can split surrogate pairs after empty Unicode matches.
  let unicodeRe;
  try {
    // avoid Babel stripping the `u` flag from a regex literal
    // eslint-disable-next-line regexp/no-empty-group -- required for testing
    unicodeRe = RegExp('(?:)', 'gu');
  } catch { /* no native u flag */ }
  // Pure delegates to the original @@replace, which is itself broken in ChakraCore.
  if (unicodeRe && unicodeRe[Symbol.replace] && unicodeRe[Symbol.replace]('\uD83D\uDE00', '-') === '-\uD83D\uDE00-') {
    assert.same(replaceAll('\uD83D\uDE00', unicodeRe, '-'), '-\uD83D\uDE00-', 'advances past surrogate pair on string replacement');
    assert.same(replaceAll('\uD83D\uDE00', unicodeRe, () => '-'), '-\uD83D\uDE00-', 'advances past surrogate pair on functional replacement');
    // JSC has a separate path for empty replacements, fixed in Safari 18.0 and Bun 1.1.1.
    const pair = '\uD83D\uDE00';
    const removal = RegExp('^|.', 'gu');
    let conversions = 0;
    const empty = { toString() {
      conversions++;
      return '';
    } };
    assert.same(replaceAll(pair, removal, ''), pair, 'removal after an empty match');
    assert.same(replaceAll(pair, removal, empty), pair, 'replacement coerced to an empty string');
    assert.same(conversions, 1, 'replacement converted once');
    assert.same(replaceAll(pair, removal, () => ''), pair, 'functional removal');
  }
  // In Safari 17 and Bun 0.7.1-1.1.0, delegating to @@replace would split the pair.
  // Older V8 and Firefox can loop here. Bun before 0.7.1 also splits pairs in replaceAll.
  if (!V8_REPLACE_UNICODE_SETS_BUG && !FIREFOX_REPLACE_UNICODE_SETS_BUG && (!BUN_VERSION || BUN_VERSION >= 7001)) {
    let gvRe;
    try {
      // eslint-disable-next-line es/no-regexp-v-flag, regexp/no-empty-group -- testing native support for the v flag
      gvRe = RegExp('(?:)', 'gv');
    } catch { /* no native v flag */ }
    if (gvRe) {
      const pair = '\uD83D\uDE00';
      const expected = '-\uD83D\uDE00-';
      assert.same(replaceAll(pair, gvRe, '-'), expected, 'unicodeSets with a string replacement');
      assert.same(replaceAll(pair, gvRe, { toString() { return '-'; } }), expected, 'unicodeSets with an object replacement');
      if (!FIREFOX_FUNCTIONAL_REPLACE_UNICODE_SETS_BUG) {
        assert.same(replaceAll(pair, gvRe, () => '-'), expected, 'unicodeSets with a functional replacement');
      }
    }
  }
  const object = {};
  assert.same(replaceAll('[object Object]', object, 'a'), 'a');

  const { exec } = RegExp.prototype;
  let calls = 0;
  let result, lastMatch;
  exec.call(/marker/, 'marker');
  // eslint-disable-next-line no-extend-native -- required for testing
  RegExp.prototype.exec = function (string) {
    calls++;
    return exec.call(this, string);
  };
  try {
    result = replaceAll('aba', 'b', '[$&]');
    // eslint-disable-next-line regexp/no-legacy-features -- required for testing
    lastMatch = RegExp.lastMatch;
  } finally {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype.exec = exec;
  }
  assert.same(result, 'a[b]a', 'a substitution with a patched RegExp#exec');
  assert.same(calls, 0, 'does not call RegExp#exec with a string search value');
  if ('lastMatch' in RegExp) assert.same(lastMatch, 'marker', 'keeps the legacy static RegExp properties');
});
