import { DESCRIPTORS, FOREIGN_REGEXP, GLOBAL, RHINO, STRICT } from '../helpers/constants.js';
import { withForeignRegExp } from '../helpers/helpers.js';

const Symbol = GLOBAL.Symbol || {};

QUnit.test('String#search regression', assert => {
  assert.isFunction(''.search);
  assert.arity(''.search, 1);
  assert.name(''.search, 'search');
  assert.looksNative(''.search);
  assert.nonEnumerable(String.prototype, 'search');
  let instance = Object(true);
  instance.search = String.prototype.search;
  assert.same(instance.search(true), 0, 'S15.5.4.12_A1_T1');
  instance = Object(false);
  instance.search = String.prototype.search;
  assert.same(instance.search(false), 0, 'S15.5.4.12_A1_T2');
  assert.same(''.search(), 0, 'S15.5.4.12_A1_T4 #1');
  assert.same('--undefined--'.search(), 0, 'S15.5.4.12_A1_T4 #2');
  assert.same('gnulluna'.search(null), 1, 'S15.5.4.12_A1_T5');
  assert.same(Object('undefined').search(undefined), 0, 'S15.5.4.12_A1_T6');
  assert.same('undefined'.search(undefined), 0, 'S15.5.4.12_A1_T7');
  assert.same(String({
    toString() { /* empty */ },
  }).search(undefined), 0, 'S15.5.4.12_A1_T8');
  assert.same('ssABB\u0041BABAB'.search({
    toString() {
      return '\u0041B';
    },
  }), 2, 'S15.5.4.12_A1_T10');
  try {
    'ABB\u0041BABAB'.search({
      toString() {
        throw new Error('intostr');
      },
    });
    assert.avoid('S15.5.4.12_A1_T11 #1 lead to throwing exception');
  } catch (error) {
    assert.same(error.message, 'intostr', 'S15.5.4.12_A1_T11 #2');
  }
  try {
    Object('ABB\u0041BABAB').search({
      toString() {
        return {};
      },
      valueOf() {
        throw new Error('intostr');
      },
    });
    assert.avoid('S15.5.4.12_A1_T12 #1 lead to throwing exception');
  } catch (error) {
    assert.same(error.message, 'intostr', 'S15.5.4.12_A1_T12 #2');
  }
  assert.same('ABB\u0041B\u0031ABAB\u0031BBAA'.search({
    toString() {
      return {};
    },
    valueOf() {
      return 1;
    },
  }), 5, 'S15.5.4.12_A1_T13');
  assert.same('ABB\u0041BABAB\u0037\u0037BBAA'.search(RegExp('77')), 9, 'S15.5.4.12_A1_T14');
  assert.same(Object('test string').search('string'), 5, 'S15.5.4.12_A2_T1');
  assert.same(Object('test string').search('String'), -1, 'S15.5.4.12_A2_T2');
  assert.same(Object('test string').search(/string/i), 5, 'S15.5.4.12_A2_T3');
  assert.same(Object('test string').search(/Four/), -1, 'S15.5.4.12_A2_T4');
  assert.same(Object('one two three four five').search(/four/), 14, 'S15.5.4.12_A2_T5');
  assert.same(Object('test string').search('nonexistent'), -1, 'S15.5.4.12_A2_T6');
  assert.same(Object('test string probe').search('string pro'), 5, 'S15.5.4.12_A2_T7');
  let string = Object('power of the power of the power of the power of the power of the power of the great sword');
  assert.same(string.search(/the/), string.search(/the/g), 'S15.5.4.12_A3_T1');
  string = Object('power \u006F\u0066 the power of the power \u006F\u0066 the power of the power \u006F\u0066 the power of the great sword');
  assert.same(string.search(/of/), string.search(/of/g), 'S15.5.4.12_A3_T2');

  assert.throws(() => ''.search.call(Symbol('search test'), /./), 'throws on symbol context');
  assert.throws(() => ''.search(Symbol('search test')), TypeError, 'throws on symbol argument');
  assert.throws(() => ''.search(Symbol.search), TypeError, 'throws on Symbol.search');

  // a regex-like argument without `@@search` is converted to a string, not read as a regex
  const regExpLike = { source: 'b', toString() { return 'a'; } };
  regExpLike[Symbol.match] = true;
  assert.same('ab'.search(regExpLike), 0, 'regex-like argument');
});

QUnit.test('RegExp#@@search appearance', assert => {
  const search = /./[Symbol.search];
  assert.isFunction(search);
  // assert.name(search, '[Symbol.search]');
  assert.arity(search, 1);
  assert.looksNative(search);
  assert.nonEnumerable(RegExp.prototype, Symbol.search);
});

QUnit.test('RegExp#@@search basic behavior', assert => {
  assert.same(/four/[Symbol.search]('one two three four five'), 14);
  assert.same(/Four/[Symbol.search]('one two three four five'), -1);
});

QUnit.test('String#search delegates to @@search', assert => {
  const string = STRICT ? 'string' : Object('string');
  const number = STRICT ? 42 : Object(42);
  const object = {};
  object[Symbol.search] = function (it) {
    return { value: it };
  };
  assert.same(string.search(object).value, string);
  assert.same(''.search.call(number, object).value, number);
  const regexp = /./;
  regexp[Symbol.search] = function (it) {
    return { value: it };
  };
  assert.same(string.search(regexp).value, string);
  assert.same(''.search.call(number, regexp).value, number);
  // V8 5.0-6.3 and Firefox 49 call a null `@@search`.
  const withNull = { toString() { return 'b'; } };
  withNull[Symbol.search] = null;
  assert.same('abc'.search(withNull), 1, 'null @@search falls back to string');
});

QUnit.test('RegExp#@@search delegates to exec', assert => {
  let execCalled = false;
  let re = /b/;
  re.lastIndex = 7;
  re.exec = function (...args) {
    execCalled = true;
    return /./.exec.apply(this, args);
  };
  assert.deepEqual(re[Symbol.search]('abc'), 1);
  assert.true(execCalled);
  assert.same(re.lastIndex, 7);

  re = /b/;
  // Not a function, should be ignored
  re.exec = 3;
  assert.deepEqual(re[Symbol.search]('abc'), 1);

  re = /b/;
  // Does not return an object, should throw
  re.exec = () => 3;
  assert.throws(() => re[Symbol.search]('abc'));
});

QUnit.test('RegExp#@@search restores negative zero after custom exec', assert => {
  const re = /x/;
  re.lastIndex = -0;
  re.exec = function () {
    assert.same(this.lastIndex, 0);
    this.lastIndex = 7;
    return { index: 42 };
  };
  assert.same('abc'.search(re), 42);
  assert.same(re.lastIndex, -0);
  re.exec = () => null;
  assert.same(re[Symbol.search]('abc'), -1);
  assert.same(re.lastIndex, -0, 'restore -0 even when exec leaves lastIndex at +0');
  // V8 5.1-5.4 and ChakraCore read lastIndex only once and write it even when it stays at +0.
  // https://github.com/chakra-core/ChakraCore/issues/5388 (consolidated into #6390)
  // https://github.com/chakra-core/ChakraCore/issues/6612
  if (DESCRIPTORS) {
    // Rhino 1.7.13-1.9.3 keeps some numbers as integers and others as doubles, Hermes < 0.13 compares NaN bits
    // eslint-disable-next-line math/no-static-nan-calculations -- testing
    for (const [first, second, expected] of [[0, 0, 0], [Number('0'), ''.length, 0], [''.length, Number('0'), 0], [1, 1, 1], [NaN, -NaN, 1]]) {
      let reads = 0;
      let writes = 0;
      const receiver = { exec() { return null; } };
      Object.defineProperty(receiver, 'lastIndex', {
        get() {
          return ++reads === 1 ? first : second;
        },
        set() {
          writes++;
        },
      });
      re[Symbol.search].call(receiver, 'a');
      assert.same(reads, 2, 'read lastIndex before and after exec');
      assert.same(writes, expected, expected ? 'reset lastIndex that is not +0, then keep it' : 'skip both writes when lastIndex stays at +0');
    }
  }
});

if (DESCRIPTORS) QUnit.test('RegExp#@@search with a non-writable lastIndex', assert => {
  const frozen = /b/;
  Object.defineProperty(frozen, 'lastIndex', { writable: false });
  // Propagate errors from native exec. FF 49-54 and Hermes < 0.3 reset lastIndex on a miss even without g or y.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=1317397
  // https://github.com/meta/hermes/blob/v0.2.1/lib/VM/JSLib/RegExp.cpp#L418-L427
  let execHitWorks = false;
  let execMissWorks = false;
  try {
    frozen.exec('abc');
    execHitWorks = true;
  } catch { /* native exec throws on non-writable lastIndex */ }
  try {
    frozen.exec('ac');
    execMissWorks = true;
  } catch { /* native exec throws on non-writable lastIndex miss */ }
  if (execHitWorks) assert.same('abc'.search(frozen), 1, 'non-writable lastIndex hit');
  else assert.throws(() => 'abc'.search(frozen), TypeError, 'propagate exec error on hit');
  if (execMissWorks) assert.same('ac'.search(frozen), -1, 'non-writable lastIndex miss');
  else assert.throws(() => 'ac'.search(frozen), TypeError, 'propagate exec error on miss');
  frozen.exec = () => null;
  assert.same(frozen[Symbol.search]('abc'), -1, 'no write when lastIndex stays at +0');
  for (const zero of [Number('0'), ''.length]) {
    const receiver = { exec() { return null; } };
    Object.defineProperty(receiver, 'lastIndex', { value: zero, writable: false });
    assert.same(frozen[Symbol.search].call(receiver, 'a'), -1, 'no write to a non-writable +0 on a generic receiver');
  }
  // IE9 lacks strict mode and Rhino can silently ignore writes even in strict mode.
  if (STRICT && !RHINO) {
    const receiver = { exec() { return null; } };
    Object.defineProperty(receiver, 'lastIndex', { value: -0, writable: false });
    assert.throws(() => frozen[Symbol.search].call(receiver, 'a'), TypeError, 'non-writable -0 on a generic receiver');
  }
  // IE11 and ChakraCore keep lastIndex writable even after defineProperty.
  // https://github.com/chakra-core/ChakraCore/issues/238
  if (STRICT && !RHINO && !Object.getOwnPropertyDescriptor(frozen, 'lastIndex').writable) {
    const frozenNegZero = /a/;
    frozenNegZero.lastIndex = -0;
    Object.defineProperty(frozenNegZero, 'lastIndex', { writable: false });
    assert.throws(() => 'a'.search(frozenNegZero), TypeError, 'non-writable -0 lastIndex throws');
  }
});

// In Rhino 1.7.13-1.9.3, defineProperty can break later assignments to a writable symbol method.
QUnit.test('RegExp#@@search remains writable', assert => {
  const original = RegExp.prototype[Symbol.search];
  let result;
  try {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype[Symbol.search] = () => 29;
    result = 'a'.search(/a/);
  } finally {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype[Symbol.search] = original;
  }
  assert.same(result, 29);
});

QUnit.test('String#search with emulated RegExp features', assert => {
  if (DESCRIPTORS) {
    assert.same('xa\nb'.search(RegExp('a.b', 's')), 1, 'dotAll');
    assert.same('ba'.search(RegExp('a', 'y')), -1, 'sticky');
  }
  const { exec } = RegExp.prototype;
  let calls = 0;
  // eslint-disable-next-line no-extend-native -- required for testing
  RegExp.prototype.exec = function (string) {
    calls++;
    return exec.call(this, string);
  };
  try {
    'a'.search(/a/);
  } finally {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype.exec = exec;
  }
  assert.same(calls, 1, 'calls a patched RegExp#exec');
});

if (FOREIGN_REGEXP) QUnit.test('String#search with a RegExp from another realm', assert => {
  withForeignRegExp(ForeignRegExp => {
    const re = new ForeignRegExp('b', 'gi');
    re.lastIndex = 2;
    assert.same('aBcb'.search(re), 1);
    assert.same(re.lastIndex, 2, 'keeps lastIndex');
    // Chrome 50 ignores own `exec` in the native method.
    if (!(Symbol.search in ForeignRegExp.prototype)) {
      const custom = new ForeignRegExp('b');
      custom.exec = () => null;
      assert.same('/b/'.search(custom), -1, 'calls own exec');
    }
    re[Symbol.search] = null;
    assert.same('/b/gi'.search(re), 0, 'null disables @@search');
  });
});
