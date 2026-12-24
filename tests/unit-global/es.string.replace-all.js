import {
  BUN_VERSION,
  DESCRIPTORS,
  FOREIGN_REGEXP,
  STRICT_CALL,
  V8_REPLACE_UNICODE_SETS_BUG,
} from '../helpers/constants.js';
import { withForeignRegExp } from '../helpers/helpers.js';

QUnit.test('String#replaceAll', assert => {
  const { replaceAll } = String.prototype;
  assert.isFunction(replaceAll);
  assert.arity(replaceAll, 2);
  assert.name(replaceAll, 'replaceAll');
  assert.looksNative(replaceAll);
  assert.nonEnumerable(String.prototype, 'replaceAll');
  assert.same('q=query+string+parameters'.replaceAll('+', ' '), 'q=query string parameters');
  assert.same('foo'.replaceAll('o', {}), 'f[object Object][object Object]');
  assert.same('[object Object]x[object Object]'.replaceAll({}, 'y'), 'yxy');
  assert.same(replaceAll.call({}, 'bject', 'lolo'), '[ololo Ololo]');
  assert.same('aba'.replaceAll('b', (search, i, string) => {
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
  assert.same('aba'.replaceAll(searcher, 'c'), 'foo');
  assert.same('aba'.replaceAll('b'), 'aundefineda');
  assert.same('xxx'.replaceAll('', '_'), '_x_x_x_');
  assert.same('121314'.replaceAll('1', '$$'), '$2$3$4', '$$');
  assert.same('121314'.replaceAll('1', '$&'), '121314', '$&');
  assert.same('121314'.replaceAll('1', '$`'), '212312134', '$`');
  assert.same('121314'.replaceAll('1', "$'"), '213142314344', "$'");

  const symbol = Symbol('replaceAll test');
  assert.throws(() => replaceAll.call(symbol, 'a', 'b'), 'throws on symbol context');
  assert.throws(() => replaceAll.call('a', symbol, 'b'), 'throws on symbol argument 1');
  assert.throws(() => replaceAll.call('a', 'b', symbol), 'throws on symbol argument 2');

  if (STRICT_CALL) {
    assert.throws(() => replaceAll.call(null, 'a', 'b'), TypeError);
    assert.throws(() => replaceAll.call(undefined, 'a', 'b'), TypeError);
  }

  // eslint-disable-next-line regexp/no-missing-g-flag -- required for testing
  assert.throws(() => 'b.b.b.b.b'.replaceAll(/\./, 'a'), TypeError);
  // eslint-disable-next-line unicorn/prefer-string-replace-all -- required for testing
  assert.same('b.b.b.b.b'.replaceAll(/\./g, 'a'), 'babababab');
  if (DESCRIPTORS) {
    assert.same('a\nb a\nb'.replaceAll(RegExp('a.b', 'gs'), 'X'), 'X X', 'dotAll');
    const probed = { lastIndex: 0, toString() { return 'b'; } };
    Object.defineProperty(probed, 'unicodeSets', {
      get() { probed.toString = () => 'a'; },
    });
    assert.same('abc'.replaceAll(probed, 'x'), 'axc', 'does not read `unicodeSets`');
  }
  // Rhino 1.7.15-1.8.1 ignores `Symbol.match` on ordinary objects.
  const nonGlobalLike = {
    [Symbol.match]: true,
    flags: 'i',
    [Symbol.replace]() { assert.avoid(); },
  };
  assert.throws(() => 'aba'.replaceAll(nonGlobalLike, 'c'), TypeError, 'non-global regex-like throws');
  const nullFlagsLike = { [Symbol.match]: true, flags: null };
  assert.throws(() => 'aba'.replaceAll(nullFlagsLike, 'c'), TypeError, 'regex-like with null flags throws');
  const globalLike = { [Symbol.match]: true, flags: 'g', toString() { return 'a'; } };
  assert.same('aaa'.replaceAll(globalLike, 'x'), 'xxx', 'global regex-like without @@replace replaces all');
  // Rhino 1.7.15-1.8.1 checks the RegExp brand even when `@@match` is false.
  const nonGlobal = /a/;
  nonGlobal[Symbol.match] = false;
  // eslint-disable-next-line regexp/no-missing-g-flag -- required for testing
  assert.same('aba'.replaceAll(nonGlobal, 'x'), 'xba', 'false @@match skips the global flag check');
  nonGlobal[Symbol.replace] = null;
  // eslint-disable-next-line regexp/no-missing-g-flag -- `@@match` is false
  assert.same('a:/a/:/a/'.replaceAll(nonGlobal, '!'), 'a:!:!', 'all literal matches with false @@match and null @@replace');
  // Safari 13.1 calls a null `@@replace`. Rhino 1.7.15-1.8.1 ignores it.
  const maskedRe = /a/g;
  maskedRe[Symbol.replace] = null;
  assert.same('a:/a/g:/a/g'.replaceAll(maskedRe, '!'), 'a:!:!', 'regexp with null @@replace coerces to literal string');
  const withNull = { toString() { return 'a'; } };
  withNull[Symbol.replace] = null;
  assert.same('aba'.replaceAll(withNull, 'x'), 'xbx', 'null @@replace falls back to string');
  // JSC before Safari 16.5 / Bun 0.7.1 can split surrogate pairs after empty Unicode matches.
  let unicodeRe;
  try {
    // avoid Babel stripping the `u` flag from a regex literal
    // eslint-disable-next-line regexp/no-empty-group -- required for testing
    unicodeRe = RegExp('(?:)', 'gu');
  } catch { /* no native u flag */ }
  if (unicodeRe) {
    assert.same('\uD83D\uDE00'.replaceAll(unicodeRe, '-'), '-\uD83D\uDE00-', 'advances past surrogate pair on string replacement');
    assert.same('\uD83D\uDE00'.replaceAll(unicodeRe, () => '-'), '-\uD83D\uDE00-', 'advances past surrogate pair on functional replacement');
    // JSC has a separate path for empty replacements, fixed in Safari 18.0 and Bun 1.1.1.
    const pair = '\uD83D\uDE00';
    const removal = RegExp('^|.', 'gu');
    let conversions = 0;
    const empty = { toString() {
      conversions++;
      return '';
    } };
    assert.same(pair.replaceAll(removal, ''), pair, 'removal after an empty match');
    assert.same(pair.replaceAll(removal, empty), pair, 'replacement coerced to an empty string');
    assert.same(conversions, 1, 'replacement converted once');
    assert.same(pair.replaceAll(removal, () => ''), pair, 'functional removal');
  }
  // In Safari 17 and Bun 0.7.1-1.1.0, delegating to @@replace would split the pair.
  // Older V8 can loop here. Bun before 0.7.1 also splits pairs in replaceAll.
  if (!V8_REPLACE_UNICODE_SETS_BUG && (!BUN_VERSION || BUN_VERSION >= 7001)) {
    let gvRe;
    try {
      // eslint-disable-next-line regexp/no-empty-group -- testing native support for the v flag
      gvRe = RegExp('(?:)', 'gv');
    } catch { /* no native v flag */ }
    if (gvRe) {
      const pair = '\uD83D\uDE00';
      const expected = '-\uD83D\uDE00-';
      assert.same(pair.replaceAll(gvRe, '-'), expected, 'unicodeSets with a string replacement');
      assert.same(pair.replaceAll(gvRe, '[$&]'), '[]\uD83D\uDE00[]', 'unicodeSets with a substitution');
      gvRe.lastIndex = 1;
      assert.same(pair.replaceAll(gvRe, { toString() { return '-'; } }), expected, 'unicodeSets with an object replacement');
      assert.same(gvRe.lastIndex, 0, 'unicodeSets resets lastIndex');
      assert.same(pair.replaceAll(gvRe, () => '-'), expected, 'unicodeSets with a functional replacement');
      // eslint-disable-next-line regexp/no-empty-group, regexp/no-missing-g-flag -- required for testing
      assert.throws(() => pair.replaceAll(RegExp('(?:)', 'v'), '-'), TypeError, 'non-global unicodeSets throws');
    }
  }
  const object = {};
  assert.same('[object Object]'.replaceAll(object, 'a'), 'a');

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
    result = 'aba'.replaceAll('b', '[$&]');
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

/* eslint-disable regexp/no-useless-dollar-replacements, regexp/prefer-escape-replacement-dollar-char -- required for testing */
/* eslint-disable unicorn/prefer-string-replace-all -- required for testing */
QUnit.test('String#replaceAll with a regexp and a replacement template', assert => {
  // IE <= 11 treats `$0` as `$&`. Safari 10-13.0 drops references to missing captures.
  assert.same('Total: X'.replaceAll(/X/g, '$0.99'), 'Total: $0.99', '`$0`');
  assert.same('Total: X'.replaceAll(/X/g, '$1.99'), 'Total: $1.99', '`$1` without captures');
  assert.same('ab'.replaceAll(/(a)/g, '$0$1|$00|$02|$2|'), '$0a|$00|$02|$2|b', 'missing references next to an existing one');
  assert.same('ab'.replaceAll(/(a)/g, '$01$11'), 'aa1b', 'two-digit references');
  assert.same('ab'.replaceAll(/(a)|(b)/g, '[$0$1|$2]'), '[$0a|][$0|b]', 'a nonparticipating capture');
  assert.same('abc'.replaceAll(/b/g, "$0[$$|$&|$`|$']"), 'a$0[$|b|a|c]c', 'other references');
  let conversions = 0;
  const template = {
    toString() {
      conversions++;
      return '$0';
    },
  };
  assert.same('aba'.replaceAll(/a/g, template), '$0b$0', 'an object template');
  assert.same(conversions, 1, 'converts the template once');
  assert.same('aba'.replaceAll(/a/g, () => '$0'), '$0b$0', 'a callback result is not a template');
  assert.same('aba'.replaceAll(/c/g, '$0'), 'aba', 'no matches');
});

QUnit.test('String#replaceAll with named groups in a replacement template', assert => {
  assert.same('aba'.replaceAll(/a/g, 'A$<n>B'), 'A$<n>BbA$<n>B', 'a regexp without named groups');
  assert.same('5 apples'.replaceAll(/(\d)/g, 'cost: $<b>$1</b>'), 'cost: $<b>5</b> apples', 'HTML after `$`');
  if (!DESCRIPTORS) return;
  const re = RegExp('(?<n>a)|(?<m>c)', 'g');
  assert.same('abc'.replaceAll(re, '[$<n>|$<m>]'), '[a|]b[|c]', 'named references');
  assert.same('aba'.replaceAll(re, 'A$<z>B$0$$<n>'), 'AB$0$<n>bAB$0$<n>', 'an unknown name and other references');
  assert.same('aba'.replaceAll(re, '$<n'), '$<nb$<n', 'an unclosed reference');
  assert.same('aba'.replaceAll(re, (match, n, m, index) => `${ n }${ index }`), 'a0ba2', 'a callback');
  assert.same('2026-12-22'.replaceAll(RegExp('(?<y>\\d+)-(?<m>\\d+)-(?<d>\\d+)', 'g'), '$<d>.$<m>.$<y>'), '22.12.2026', 'reordering');
});

QUnit.test('String#replaceAll resets lastIndex', assert => {
  // Firefox < 34 and Safari 5.1 do not reset it.
  const re = /a/g;
  re.lastIndex = 1;
  assert.same('aba'.replaceAll(re, 'c'), 'cbc', 'replaces all matches');
  assert.same(re.lastIndex, 0, 'after a replacement');
  re.lastIndex = 1;
  assert.same('b'.replaceAll(re, 'c'), 'b', 'no matches');
  assert.same(re.lastIndex, 0, 'without matches');
  re.lastIndex = undefined;
  'b'.replaceAll(re, 'c');
  assert.same(re.lastIndex, 0, 'a falsy value');
  re.lastIndex = 1;
  assert.same('aba'.replaceAll(re, { toString() { return String(re.lastIndex); } }), '1b1', 'after converting the template');
  const throwing = {
    toString() {
      re.lastIndex = 2;
      throw new Error();
    },
  };
  assert.throws(() => 'aba'.replaceAll(re, throwing), Error);
  assert.same(re.lastIndex, 2, 'not after a failed conversion');
  assert.same('aba'.replaceAll(re, () => {
    re.lastIndex = 3;
    return 'b';
  }), 'bbb', 'a callback');
  assert.same(re.lastIndex, 3, 'keeps a value set by a callback');
});

if (FOREIGN_REGEXP) QUnit.test('String#replaceAll with a RegExp from another realm', assert => {
  withForeignRegExp(ForeignRegExp => {
    const re = new ForeignRegExp('b', 'gi');
    assert.same('aBcb'.replaceAll(re, 'x'), 'axcx');
    // The native method of another realm loses `$0` in Safari 10-13.0.
    if (!(Symbol.replace in ForeignRegExp.prototype)) assert.same('aBcb'.replaceAll(re, '$0'), 'a$0c$0', '$0 in the replacement');
    assert.throws(() => 'abc'.replaceAll(new ForeignRegExp('b'), 'x'), TypeError, 'non-global');
    re[Symbol.replace] = null;
    assert.same('b/b/gi'.replaceAll(re, 'x'), 'bx', 'null disables @@replace');
  });
});
