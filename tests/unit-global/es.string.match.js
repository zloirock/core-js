// TODO: fix escaping in regexps
/* eslint-disable regexp/prefer-regexp-exec -- required for testing */
import {
  DESCRIPTORS,
  FOREIGN_REGEXP,
  GLOBAL,
  IE8_UNMATCHED_CAPTURES_BUG,
  RHINO_ACCEPTS_INVALID_EXEC_RESULT,
  STRICT,
} from '../helpers/constants.js';
import { withForeignRegExp } from '../helpers/helpers.js';

const Symbol = GLOBAL.Symbol || {};

QUnit.test('String#match regression', assert => {
  assert.isFunction(''.match);
  assert.arity(''.match, 1);
  assert.name(''.match, 'match');
  assert.looksNative(''.match);
  assert.nonEnumerable(String.prototype, 'match');
  let instance = Object(true);
  instance.match = String.prototype.match;
  assert.same(instance.match(true)[0], 'true', 'S15.5.4.10_A1_T1');
  instance = Object(false);
  instance.match = String.prototype.match;
  assert.same(instance.match(false)[0], 'false', 'S15.5.4.10_A1_T2');
  let matched = ''.match();
  let expected = RegExp().exec('');
  assert.same(matched.length, expected.length, 'S15.5.4.10_A1_T4 #1');
  assert.same(matched.index, expected.index, 'S15.5.4.10_A1_T4 #2');
  assert.same(matched.input, expected.input, 'S15.5.4.10_A1_T4 #3');
  assert.same('gnulluna'.match(null)[0], 'null', 'S15.5.4.10_A1_T5');
  matched = Object('undefined').match(undefined);
  expected = RegExp(undefined).exec('undefined');
  assert.same(matched.length, expected.length, 'S15.5.4.10_A1_T6 #1');
  assert.same(matched.index, expected.index, 'S15.5.4.10_A1_T6 #2');
  assert.same(matched.input, expected.input, 'S15.5.4.10_A1_T6 #3');
  let object = { toString() { /* empty */ } };
  matched = String(object).match(undefined);
  expected = RegExp(undefined).exec('undefined');
  assert.same(matched.length, expected.length, 'S15.5.4.10_A1_T8 #1');
  assert.same(matched.index, expected.index, 'S15.5.4.10_A1_T8 #2');
  assert.same(matched.input, expected.input, 'S15.5.4.10_A1_T8 #3');
  object = { toString() { return '\u0041B'; } };
  let string = 'ABB\u0041BABAB';
  assert.same(string.match(object)[0], 'AB', 'S15.5.4.10_A1_T10');
  object = { toString() { throw new Error('intostr'); } };
  try {
    string.match(object);
    assert.avoid('S15.5.4.10_A1_T11 #1 lead to throwing exception');
  } catch (error) {
    assert.same(error.message, 'intostr', `S15.5.4.10_A1_T11 #1.1: Exception === "intostr". Actual: ${ error }`);
  }
  object = {
    toString() {
      return {};
    },
    valueOf() {
      throw new Error('intostr');
    },
  };
  try {
    string.match(object);
    assert.avoid('S15.5.4.10_A1_T12 #1 lead to throwing exception');
  } catch (error) {
    assert.same(error.message, 'intostr', `S15.5.4.10_A1_T12 #1.1: Exception === "intostr". Actual: ${ error }`);
  }
  object = {
    toString() {
      return {};
    },
    valueOf() {
      return 1;
    },
  };
  assert.same('ABB\u0041B\u0031ABAB\u0031BBAA'.match(object)[0], '1', 'S15.5.4.10_A1_T13 #1');
  assert.same('ABB\u0041B\u0031ABAB\u0031BBAA'.match(object).length, 1, 'S15.5.4.10_A1_T13 #2');
  let regexp = RegExp('77');
  assert.same('ABB\u0041BABAB\u0037\u0037BBAA'.match(regexp)[0], '77', 'S15.5.4.10_A1_T14');
  string = '1234567890';
  assert.same(string.match(3)[0], '3', 'S15.5.4.10_A2_T1 #1');
  assert.same(string.match(3).length, 1, 'S15.5.4.10_A2_T1 #2');
  assert.same(string.match(3).index, 2, 'S15.5.4.10_A2_T1 #3');
  assert.same(string.match(3).input, string, 'S15.5.4.10_A2_T1 #4');
  let matches = ['34', '34', '34'];
  string = '343443444';
  assert.same(string.match(/34/g).length, 3, 'S15.5.4.10_A2_T2 #1');
  for (let i = 0, { length } = matches; i < length; ++i) {
    assert.same(string.match(/34/g)[i], matches[i], 'S15.5.4.10_A2_T2 #2');
  }
  matches = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
  string = '123456abcde7890';
  assert.same(string.match(/\d/g).length, 10, 'S15.5.4.10_A2_T3 #1');
  for (let i = 0, { length } = matches; i < length; ++i) {
    assert.same(string.match(/\d/g)[i], matches[i], 'S15.5.4.10_A2_T3 #2');
  }
  matches = ['12', '34', '56', '78', '90'];
  assert.same(string.match(/\d{2}/g).length, 5, 'S15.5.4.10_A2_T4 #1');
  for (let i = 0, { length } = matches; i < length; ++i) {
    assert.same(string.match(/\d{2}/g)[i], matches[i], 'S15.5.4.10_A2_T4 #2');
  }
  matches = ['ab', 'cd'];
  assert.same(string.match(/\D{2}/g).length, 2, 'S15.5.4.10_A2_T5 #1');
  for (let i = 0, { length } = matches; i < length; ++i) {
    assert.same(string.match(/\D{2}/g)[i], matches[i], 'S15.5.4.10_A2_T5 #2');
  }
  string = 'Boston, Mass. 02134';
  assert.same(string.match(/(\d{5})([ -]?\d{4})?$/)[0], '02134', 'S15.5.4.10_A2_T6 #1');
  assert.same(string.match(/(\d{5})([ -]?\d{4})?$/)[1], '02134', 'S15.5.4.10_A2_T6 #2');
  if (!IE8_UNMATCHED_CAPTURES_BUG) assert.same(string.match(/(\d{5})([ -]?\d{4})?$/)[2], undefined, 'S15.5.4.10_A2_T6 #3');
  assert.same(string.match(/(\d{5})([ -]?\d{4})?$/).length, 3, 'S15.5.4.10_A2_T6 #4');
  assert.same(string.match(/(\d{5})([ -]?\d{4})?$/).index, 14, 'S15.5.4.10_A2_T6 #5');
  assert.same(string.match(/(\d{5})([ -]?\d{4})?$/).input, string, 'S15.5.4.10_A2_T6 #6');
  assert.same(string.match(/(\d{5})([ -]?\d{4})?$/g).length, 1, 'S15.5.4.10_A2_T7 #1');
  assert.same(string.match(/(\d{5})([ -]?\d{4})?$/g)[0], '02134', 'S15.5.4.10_A2_T7 #2');
  if (!IE8_UNMATCHED_CAPTURES_BUG) {
    matches = ['02134', '02134', undefined];
    string = 'Boston, MA 02134';
    regexp = /(\d{5})([ -]?\d{4})?$/;
    regexp.lastIndex = 0;
    assert.same(string.match(regexp).length, 3, 'S15.5.4.10_A2_T8 #1');
    assert.same(string.match(regexp).index, string.lastIndexOf('0'), 'S15.5.4.10_A2_T8 #2');
    for (let i = 0, { length } = matches; i < length; ++i) {
      assert.same(string.match(regexp)[i], matches[i], 'S15.5.4.10_A2_T8 #3');
    }
    regexp.lastIndex = string.length;
    assert.same(string.match(regexp).length, 3, 'S15.5.4.10_A2_T9 #1');
    assert.same(string.match(regexp).index, string.lastIndexOf('0'), 'S15.5.4.10_A2_T9 #2');
    for (let i = 0, { length } = matches; i < length; ++i) {
      assert.same(string.match(regexp)[i], matches[i], 'S15.5.4.10_A2_T9 #3');
    }
    regexp.lastIndex = string.lastIndexOf('0');
    assert.same(string.match(regexp).length, 3, 'S15.5.4.10_A2_T10 #1');
    assert.same(string.match(regexp).index, string.lastIndexOf('0'), 'S15.5.4.10_A2_T10 #2');
    for (let i = 0, { length } = matches; i < length; ++i) {
      assert.same(string.match(regexp)[i], matches[i], 'S15.5.4.10_A2_T10 #3');
    }
    regexp.lastIndex = string.lastIndexOf('0') + 1;
    assert.same(string.match(regexp).length, 3, 'S15.5.4.10_A2_T11 #1');
    assert.same(string.match(regexp).index, string.lastIndexOf('0'), 'S15.5.4.10_A2_T11 #2');
    for (let i = 0, { length } = matches; i < length; ++i) {
      assert.same(string.match(regexp)[i], matches[i], 'S15.5.4.10_A2_T11 #3');
    }
  }
  string = 'Boston, MA 02134';
  regexp = /(\d{5})([ -]?\d{4})?$/g;
  assert.same(string.match(regexp).length, 1, 'S15.5.4.10_A2_T12 #1');
  assert.same(string.match(regexp)[0], '02134', 'S15.5.4.10_A2_T12 #2');
  regexp.lastIndex = 0;
  assert.same(string.match(regexp).length, 1, 'S15.5.4.10_A2_T13 #1');
  assert.same(string.match(regexp)[0], '02134', 'S15.5.4.10_A2_T13 #2');
  regexp.lastIndex = string.length;
  assert.same(string.match(regexp).length, 1, 'S15.5.4.10_A2_T14 #1');
  assert.same(string.match(regexp)[0], '02134', 'S15.5.4.10_A2_T14 #2');
  regexp.lastIndex = string.lastIndexOf('0');
  assert.same(string.match(regexp).length, 1, 'S15.5.4.10_A2_T15 #1');
  assert.same(string.match(regexp)[0], '02134', 'S15.5.4.10_A2_T15 #2');
  regexp.lastIndex = string.lastIndexOf('0') + 1;
  assert.same(string.match(regexp).length, 1, 'S15.5.4.10_A2_T16 #1');
  assert.same(string.match(regexp)[0], '02134', 'S15.5.4.10_A2_T16 #2');
  regexp = /0./;
  const number = 10203040506070809000;
  assert.same(''.match.call(number, regexp)[0], '02', 'S15.5.4.10_A2_T17 #1');
  assert.same(''.match.call(number, regexp).length, 1, 'S15.5.4.10_A2_T17 #2');
  assert.same(''.match.call(number, regexp).index, 1, 'S15.5.4.10_A2_T17 #3');
  assert.same(''.match.call(number, regexp).input, String(number), 'S15.5.4.10_A2_T17 #4');
  regexp.lastIndex = 0;
  assert.same(''.match.call(number, regexp)[0], '02', 'S15.5.4.10_A2_T18 #1');
  assert.same(''.match.call(number, regexp).length, 1, 'S15.5.4.10_A2_T18 #2');
  assert.same(''.match.call(number, regexp).index, 1, 'S15.5.4.10_A2_T18 #3');
  assert.same(''.match.call(number, regexp).input, String(number), 'S15.5.4.10_A2_T18 #4');

  assert.throws(() => ''.match.call(Symbol('match test'), /./), 'throws on symbol context');
  assert.throws(() => ''.match(Symbol('match test')), TypeError, 'throws on symbol argument');
  assert.throws(() => ''.match(Symbol.match), TypeError, 'throws on Symbol.match');
});

QUnit.test('String#match resets lastIndex of a global regexp', assert => {
  // Firefox < 34, Safari 5.1 and IE8 do not reset it.
  const re = /a/g;
  re.lastIndex = 1;
  assert.deepEqual('aba'.match(re), ['a', 'a'], 'returns all matches');
  assert.same(re.lastIndex, 0, 'after matches');
  re.lastIndex = 1;
  assert.same('b'.match(re), null, 'no matches');
  assert.same(re.lastIndex, 0, 'without matches');
  re.lastIndex = undefined;
  'b'.match(re);
  assert.same(re.lastIndex, 0, 'a falsy value');
  const single = /a/;
  single.lastIndex = 1;
  assert.same('aba'.match(single).index, 0, 'a non-global regexp');
  assert.same(single.lastIndex, 1, 'keeps lastIndex of a non-global regexp');
});

QUnit.test('RegExp#@@match appearance', assert => {
  const match = /./[Symbol.match];
  assert.isFunction(match);
  // assert.name(match, '[Symbol.match]');
  assert.arity(match, 1);
  assert.looksNative(match);
  assert.nonEnumerable(RegExp.prototype, Symbol.match);
});

QUnit.test('RegExp#@@match basic behavior', assert => {
  const string = '123456abcde7890';
  const matches = ['12', '34', '56', '78', '90'];
  assert.same(/\d{2}/g[Symbol.match](string).length, 5);
  for (let i = 0, { length } = matches; i < length; ++i) {
    assert.same(/\d{2}/g[Symbol.match](string)[i], matches[i]);
  }
});

QUnit.test('String#match delegates to @@match', assert => {
  const string = STRICT ? 'string' : Object('string');
  const number = STRICT ? 42 : Object(42);
  const object = {};
  object[Symbol.match] = function (it) {
    return { value: it };
  };
  assert.same(string.match(object).value, string);
  assert.same(''.match.call(number, object).value, number);
  const regexp = /./;
  regexp[Symbol.match] = function (it) {
    return { value: it };
  };
  assert.same(string.match(regexp).value, string);
  assert.same(''.match.call(number, regexp).value, number);
  if (DESCRIPTORS) {
    const probed = { lastIndex: 0, toString() { return 'b'; } };
    Object.defineProperty(probed, 'unicodeSets', {
      get() { probed.toString = () => 'a'; },
    });
    assert.same('abc'.match(probed)?.index, 1, 'does not read `unicodeSets`');
  }
  // V8 5.0-6.3 calls a null `@@match`.
  const withNull = { toString() { return 'b'; } };
  withNull[Symbol.match] = null;
  assert.same('abc'.match(withNull)?.index, 1, 'null @@match falls back to string');
});

QUnit.test('RegExp#@@match delegates to exec', assert => {
  function exec(...args) {
    execCalled = true;
    return /./.exec.apply(this, args);
  }

  let execCalled = false;
  let re = /[ac]/;
  re.exec = exec;
  assert.deepEqual(re[Symbol.match]('abc'), ['a']);
  assert.true(execCalled);

  re = /a/;
  // Not a function, should be ignored
  re.exec = 3;
  assert.deepEqual(re[Symbol.match]('abc'), ['a']);

  re = /a/;
  // Does not return an object, should throw
  re.exec = () => 3;
  if (!RHINO_ACCEPTS_INVALID_EXEC_RESULT) assert.throws(() => re[Symbol.match]('abc'));

  // The ChakraCore Unicode workaround also handles plain regexps.
  if (DESCRIPTORS) {
    let reads = 0;
    re = /b/g;
    Object.defineProperty(re, 'exec', { get() {
      reads++;
      return RegExp.prototype.exec;
    } });
    assert.same('xyz'.match(re), null);
    assert.same(reads, 1, 'one exec lookup on a miss');
    if (GLOBAL.process?.jsEngine === 'chakracore') {
      reads = 0;
      assert.arrayEqual('abc'.match(re), ['b']);
      assert.same(reads, 2, 'one exec lookup per attempt');
    }
  }
});

QUnit.test('RegExp#@@match advances after empty custom matches', assert => {
  const re = /x/g;
  const indices = [];
  re.lastIndex = 7;
  re.exec = function () {
    indices.push(this.lastIndex);
    return indices.length <= 2 ? [''] : null;
  };
  assert.deepEqual('ab'.match(re), ['', '']);
  assert.deepEqual(indices, [0, 1, 2]);
});

QUnit.test('RegExp#@@match global+unicode empty match at string end', assert => {
  // eslint-disable-next-line regexp/no-empty-group -- testing
  const result = 'abc'.match(/(?:)/gu);
  assert.arrayEqual(result, ['', '', '', ''], 'does not infinite loop on global+unicode empty match');
  // ChakraCore can split surrogate pairs after empty Unicode matches.
  let unicodeRe;
  try {
    // avoid Babel stripping the `u` flag from a regex literal
    // eslint-disable-next-line regexp/no-empty-group -- testing
    unicodeRe = RegExp('(?:)', 'gu');
  } catch { /* no native u flag */ }
  if (unicodeRe) {
    assert.arrayEqual('\uD83D\uDE00'.match(unicodeRe), ['', ''], 'advances past surrogate pair on empty match');
  }
  let gvRe;
  try {
    // eslint-disable-next-line regexp/no-empty-group -- testing
    gvRe = RegExp('(?:)', 'gv');
  } catch { /* no native v flag */ }
  if (gvRe) {
    gvRe.lastIndex = 1;
    assert.arrayEqual('\uD83D\uDE00'.match(gvRe), ['', ''], 'advances past surrogate pair on empty unicodeSets match');
    assert.same(gvRe.lastIndex, 0, 'unicodeSets resets lastIndex');
    // eslint-disable-next-line regexp/no-empty-group, sonarjs/stateful-regex -- testing
    assert.arrayEqual('\uD83D\uDE00'.match(RegExp('(?:)', 'gvy')), ['', ''], 'advances past surrogate pair on empty sticky unicodeSets match');
    // eslint-disable-next-line regexp/no-useless-set-operand -- testing the `v` syntax
    assert.arrayEqual('AB\uD83D\uDE00'.match(RegExp('[[ab]&&b]|(?=\uD83D\uDE00)', 'giv')), ['B', ''], 'unicodeSets with a set operation and other flags');
  }
});

QUnit.test('String#match with emulated RegExp features', assert => {
  if (DESCRIPTORS) {
    assert.same('a\nb'.match(RegExp('a.b', 's'))?.[0], 'a\nb', 'dotAll');
    assert.arrayEqual('a\nb a\nb'.match(RegExp('a.b', 'gs')), ['a\nb', 'a\nb'], 'dotAll, global');
    assert.same('bab'.match(Object.freeze(RegExp('a.', 's')))?.[0], 'ab', 'dotAll, frozen');
    assert.same('x2020'.match(RegExp('(?<year>\\d{4})'))?.groups?.year, '2020', 'named groups');
    assert.same('ba'.match(RegExp('a', 'y')), null, 'sticky');
    const sticky = RegExp('b', 'y');
    sticky.lastIndex = 1;
    assert.same('ab'.match(sticky)?.[0], 'b', 'sticky, lastIndex');
    // eslint-disable-next-line regexp/no-empty-group, sonarjs/stateful-regex -- required for testing
    assert.arrayEqual('a'.match(RegExp('(?:)', 'gy')), ['', ''], 'sticky, global, empty match');
    // eslint-disable-next-line sonarjs/stateful-regex -- required for testing
    assert.arrayEqual('ab'.match(RegExp('a|\\bb', 'gy')), ['a'], 'sticky, global, word boundary');
  }
  const { exec } = RegExp.prototype;
  let calls = 0;
  // eslint-disable-next-line no-extend-native -- required for testing
  RegExp.prototype.exec = function (string) {
    calls++;
    return exec.call(this, string);
  };
  try {
    'a'.match(/a/);
  } finally {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype.exec = exec;
  }
  assert.same(calls, 1, 'calls a patched RegExp#exec');
});

if (FOREIGN_REGEXP) QUnit.test('String#match with a RegExp from another realm', assert => {
  withForeignRegExp(ForeignRegExp => {
    const re = new ForeignRegExp('b', 'g');
    re.lastIndex = 2;
    assert.arrayEqual('abcb'.match(re), ['b', 'b']);
    assert.same(re.lastIndex, 0, 'resets lastIndex');
    assert.arrayEqual('ABC'.match(new ForeignRegExp('(b)c', 'i')), ['BC', 'B'], 'non-global');
    // Chrome 50 ignores own `exec` in the native method.
    if (!(Symbol.match in ForeignRegExp.prototype)) {
      const custom = new ForeignRegExp('b');
      custom.exec = () => null;
      assert.same('/b/'.match(custom), null, 'calls own exec');
    }
    re[Symbol.match] = null;
    assert.arrayEqual('/b/g'.match(re), ['/b/g'], 'null disables @@match');
  });
});
