import { STRICT_CALL } from '../helpers/constants.js';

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
  Object.assign(String.prototype, { 1: '&', 2: '0' });
  try {
    assert.same('a'.replaceAll('a', '$'), '$', 'does not read past the end of the template');
    assert.same('a'.replaceAll('a', '$0'), '$0', 'does not read past the end of a reference');
  } finally {
    delete String.prototype[1];
    delete String.prototype[2];
  }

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
  assert.same('a\nb a\nb'.replaceAll(RegExp('a.b', 'gs'), 'X'), 'X X', 'dotAll');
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
