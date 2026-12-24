import {
  BUN_VERSION,
  FOREIGN_REGEXP,
  IE8_REPLACE_LAST_INDEX_BUG,
  STRICT_CALL,
  V8_REPLACE_UNICODE_SETS_BUG,
  WEBKIT_REPLACE_ALL_STICKY_BUG,
} from '../helpers/constants.js';
import { withForeignRegExp } from '../helpers/helpers.js';

import defineProperty from 'core-js-pure/es/object/define-property';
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
  // Older V8 can loop here. Bun before 0.7.1 also splits pairs in replaceAll.
  if (!V8_REPLACE_UNICODE_SETS_BUG && (!BUN_VERSION || BUN_VERSION >= 7001)) {
    let gvRe;
    try {
      // eslint-disable-next-line es/no-regexp-v-flag, regexp/no-empty-group -- testing native support for the v flag
      gvRe = RegExp('(?:)', 'gv');
    } catch { /* no native v flag */ }
    if (gvRe) {
      const pair = '\uD83D\uDE00';
      const expected = '-\uD83D\uDE00-';
      assert.same(replaceAll(pair, gvRe, '-'), expected, 'unicodeSets with a string replacement');
      assert.same(replaceAll(pair, gvRe, '[$&]'), '[]\uD83D\uDE00[]', 'unicodeSets with a substitution');
      gvRe.lastIndex = 1;
      assert.same(replaceAll(pair, gvRe, { toString() { return '-'; } }), expected, 'unicodeSets with an object replacement');
      assert.same(gvRe.lastIndex, 0, 'unicodeSets resets lastIndex');
      assert.same(replaceAll(pair, gvRe, () => '-'), expected, 'unicodeSets with a functional replacement');
      // eslint-disable-next-line es/no-regexp-v-flag, regexp/no-empty-group -- required for testing
      assert.throws(() => replaceAll(pair, RegExp('(?:)', 'v'), '-'), TypeError, 'non-global unicodeSets throws');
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

QUnit.test('String#replaceAll with a regexp and a replacement template', assert => {
  // IE <= 11 treats `$0` as `$&`. Safari 10-13.0 drops references to missing captures.
  assert.same(replaceAll('Total: X', /X/g, '$0.99'), 'Total: $0.99', '`$0`');
  assert.same(replaceAll('Total: X', /X/g, '$1.99'), 'Total: $1.99', '`$1` without captures');
  assert.same(replaceAll('ab', /(a)/g, '$0$1|$00|$02|$2|'), '$0a|$00|$02|$2|b', 'missing references next to an existing one');
  assert.same(replaceAll('ab', /(a)/g, '$01$11'), 'aa1b', 'two-digit references');
  assert.same(replaceAll('ab', /(a)|(b)/g, '[$0$1|$2]'), '[$0a|][$0|b]', 'a nonparticipating capture');
  assert.same(replaceAll('abc', /b/g, "$0[$$|$&|$`|$']"), 'a$0[$|b|a|c]c', 'other references');
  let conversions = 0;
  const template = {
    toString() {
      conversions++;
      return '$0';
    },
  };
  assert.same(replaceAll('aba', /a/g, template), '$0b$0', 'an object template');
  assert.same(conversions, 1, 'converts the template once');
  assert.same(replaceAll('aba', /a/g, () => '$0'), '$0b$0', 'a callback result is not a template');
  assert.same(replaceAll('aba', /c/g, '$0'), 'aba', 'no matches');
});

QUnit.test('String#replaceAll with named groups in a replacement template', assert => {
  assert.same(replaceAll('aba', /a/g, 'A$<n>B'), 'A$<n>BbA$<n>B', 'a regexp without named groups');
  assert.same(replaceAll('5 apples', /(\d)/g, 'cost: $<b>$1</b>'), 'cost: $<b>5</b> apples', 'HTML after `$`');
  let re;
  try {
    re = RegExp('(?<n>a)|(?<m>c)', 'g');
  } catch { /* named groups are not supported */ }
  if (!re) return;
  // Safari 11.1-13.1 ignores named groups in `RegExp#@@replace`.
  assert.same(replaceAll('abc', re, '[$<n>|$<m>]'), '[a|]b[|c]', 'named references');
  assert.same(replaceAll('aba', re, 'A$<z>B$0$$<n>'), 'AB$0$<n>bAB$0$<n>', 'an unknown name and other references');
  assert.same(replaceAll('aba', re, '$<n'), '$<nb$<n', 'an unclosed reference');
  assert.same(replaceAll('aba', re, (match, n, m, index) => `${ n }${ index }`), 'a0ba2', 'a callback');
  assert.same(replaceAll('2026-12-22', RegExp('(?<y>\\d+)-(?<m>\\d+)-(?<d>\\d+)', 'g'), '$<d>.$<m>.$<y>'), '22.12.2026', 'reordering');
  assert.same(replaceAll('\uD83D\uDE00a', RegExp('(?<n>.)', 'gu'), '[$<n>]'), '[\uD83D\uDE00][a]', 'a surrogate pair');
  // Safari 11.1-13.1 needs `String#replace` here, which splits surrogate pairs after empty matches.
  if (re[Symbol.replace] && re[Symbol.replace]('a', '$<n>') === 'a') {
    assert.same(replaceAll('\uD83D\uDE00', RegExp('(?=(?<n>.))', 'gu'), '[$<n>]'), '[\uD83D\uDE00]\uD83D\uDE00', 'an empty match before a surrogate pair');
  }
  if (!WEBKIT_REPLACE_ALL_STICKY_BUG) {
    const sticky = RegExp('(?<n>a)', 'y');
    sticky[Symbol.match] = false;
    sticky.lastIndex = 1;
    assert.same(replaceAll('aab', sticky, '$$<n>'), 'a$<n>b', 'a non-global sticky regexp');
    assert.same(sticky.lastIndex, 2, 'updates lastIndex of a non-global sticky regexp');
    assert.same(replaceAll('aab', sticky, '$$<n>'), 'aab', 'a non-global sticky regexp without a match');
    assert.same(sticky.lastIndex, 0, 'resets lastIndex of a non-global sticky regexp');
  }
});

QUnit.test('String#replaceAll resets lastIndex', assert => {
  // Firefox < 34 and Safari 5.1 do not reset it.
  const re = /a/g;
  re.lastIndex = 1;
  assert.same(replaceAll('aba', re, 'c'), 'cbc', 'replaces all matches');
  if (!IE8_REPLACE_LAST_INDEX_BUG) assert.same(re.lastIndex, 0, 'after a replacement');
  re.lastIndex = 1;
  assert.same(replaceAll('b', re, 'c'), 'b', 'no matches');
  assert.same(re.lastIndex, 0, 'without matches');
  re.lastIndex = undefined;
  replaceAll('b', re, 'c');
  assert.same(re.lastIndex, 0, 'a falsy value');
  re.lastIndex = 1;
  assert.same(replaceAll('aba', re, { toString() { return String(re.lastIndex); } }), '1b1', 'after converting the template');
  const throwing = {
    toString() {
      re.lastIndex = 2;
      throw new Error();
    },
  };
  assert.throws(() => replaceAll('aba', re, throwing), Error);
  assert.same(re.lastIndex, 2, 'not after a failed conversion');
  const string = {
    toString() {
      // eslint-disable-next-line es/no-regexp-prototype-compile, regexp/no-legacy-features -- the conversion makes the regexp non-global
      re.compile('a', '');
      re.lastIndex = 1;
      return 'aba';
    },
  };
  if ('compile' in re) assert.same(replaceAll(string, re, () => String(re.lastIndex)), '1ba', 'not after removing the global flag');
});

if (FOREIGN_REGEXP) QUnit.test('String#replaceAll with a RegExp from another realm', assert => {
  withForeignRegExp(ForeignRegExp => {
    const re = new ForeignRegExp('b', 'gi');
    assert.same(replaceAll('aBcb', re, 'x'), 'axcx');
    // The native method of another realm loses `$0` in Safari 10-13.0.
    if (!(Symbol.replace in ForeignRegExp.prototype)) assert.same(replaceAll('aBcb', re, '$0'), 'a$0c$0', '$0 in the replacement');
    assert.throws(() => replaceAll('abc', new ForeignRegExp('b'), 'x'), TypeError, 'non-global');
    re[Symbol.replace] = null;
    assert.same(replaceAll('b/b/gi', re, 'x'), 'bx', 'null disables @@replace');
    defineProperty(ForeignRegExp.prototype, 'flags', { value: '' });
    assert.throws(() => replaceAll('abc', new ForeignRegExp('b', 'g'), 'x'), TypeError, 'inherited `flags`');
  });
});
