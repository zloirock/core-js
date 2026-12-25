/* eslint-disable regexp/no-unused-capturing-group, unicorn/prefer-string-replace-all -- required for testing */
import {
  DESCRIPTORS,
  FOREIGN_REGEXP,
  GLOBAL,
  NATIVE,
  PROTO,
  RHINO,
  RHINO_ACCEPTS_INVALID_EXEC_RESULT,
  RHINO_UNBOXES_STRING_RECEIVER,
  STRICT,
  V8_REPLACE_UNICODE_SETS_BUG,
} from '../helpers/constants.js';
import { checkNoArraySpecies, withForeignRegExp, withNonSpreadableArrays } from '../helpers/helpers.js';

const Symbol = GLOBAL.Symbol || {};

if (FOREIGN_REGEXP) QUnit.test('String#replace and String#split with a RegExp from another realm', assert => {
  withForeignRegExp(ForeignRegExp => {
    const re = new ForeignRegExp('b');
    assert.same('abc'.replace(re, 'x'), 'axc');
    assert.arrayEqual('abc'.split(re), ['a', 'c']);
    assert.arrayEqual('aBc'.split(new ForeignRegExp('b', 'i')), ['a', 'c'], 'keeps flags');
    if (!(Symbol.split in ForeignRegExp.prototype)) {
      assert.arrayEqual('a/b/cb'.split(new ForeignRegExp('(b)'), 2), ['a/', 'b'], 'limit reached on a capture');
    }
    // The native method of another realm ignores own `exec` in Chrome 50 and loses `$0` in Safari 10-13.0.
    if (!(Symbol.replace in ForeignRegExp.prototype)) {
      assert.same('abc'.replace(re, '$0'), 'a$0c', '$0 in the replacement');
      const custom = new ForeignRegExp('b');
      custom.exec = () => null;
      assert.same('abc'.replace(custom, 'x'), 'abc', 'calls own exec');
    }
    assert.same('abc'.replace(re, {
      toString() {
        re[Symbol.replace] = null;
        return 'x';
      },
    }), 'axc', 'replacement cannot change the selected method');
    assert.same('/b/'.replace(re, 'x'), 'x', 'null disables @@replace');
    assert.arrayEqual('abc'.split(re, {
      valueOf() {
        re[Symbol.split] = null;
        return 5;
      },
    }), ['a', 'c'], 'limit cannot change the selected method');
    assert.arrayEqual('a/b/c'.split(re), ['a', 'c'], 'null disables @@split');
  });
});

QUnit.test('String#replace regression', assert => {
  assert.isFunction(''.replace);
  assert.arity(''.replace, 2);
  assert.name(''.replace, 'replace');
  assert.looksNative(''.replace);
  assert.nonEnumerable(String.prototype, 'replace');
  let instance = Object(true);
  instance.replace = String.prototype.replace;
  assert.same(instance.replace(true, 1), '1', 'S15.5.4.11_A1_T1');
  instance = Object(false);
  instance.replace = String.prototype.replace;
  assert.same(instance.replace(false, undefined), 'undefined', 'S15.5.4.11_A1_T2');
  assert.same('gnulluna'.replace(null, (a1, a2) => `${ a2 }`), 'g1una', 'S15.5.4.11_A1_T4');
  assert.same('gnulluna'.replace(null, () => { /* empty */ }), 'gundefineduna', 'S15.5.4.11_A1_T5');
  assert.same(Object('undefined').replace(undefined, (a1, a2) => a2 + 42), '42', 'S15.5.4.11_A1_T6');
  assert.same('undefined'.replace('e', undefined), 'undundefinedfined', 'S15.5.4.11_A1_T7');
  assert.same(String({
    toString() { /* empty */ },
  }).replace(/e/g, undefined), 'undundefinedfinundefinedd', 'S15.5.4.11_A1_T8');
  assert.same(new String({
    valueOf() { /* empty */ },
    toString: undefined,
  }).replace(function () { /* empty */ }(), (a1, a2, a3) => a1 + a2 + a3), 'undefined0undefined', 'S15.5.4.11_A1_T9');
  assert.same('ABB\u0041BABAB'.replace({
    toString() {
      return '\u0041B';
    },
  }, () => { /* empty */ }), 'undefinedBABABAB', 'S15.5.4.11_A1_T10');
  if (NATIVE) {
    try {
      'ABB\u0041BABAB'.replace({
        toString() {
          throw new Error('insearchValue');
        },
      }, {
        toString() {
          throw new Error('inreplaceValue');
        },
      });
      assert.avoid('S15.5.4.11_A1_T11 #1 lead to throwing exception');
    } catch (error) {
      assert.same(error.message, 'insearchValue', 'S15.5.4.11_A1_T11 #2');
    }
    try {
      Object('ABB\u0041BABAB').replace({
        toString() {
          return {};
        },
        valueOf() {
          throw new Error('insearchValue');
        },
      }, {
        toString() {
          throw new Error('inreplaceValue');
        },
      });
      assert.avoid('S15.5.4.11_A1_T12 #1 lead to throwing exception');
    } catch (error) {
      assert.same(error.message, 'insearchValue', 'S15.5.4.11_A1_T12 #2');
    }
  }
  try {
    'ABB\u0041BABAB\u0031BBAA'.replace({
      toString() {
        return {};
      },
      valueOf() {
        throw new Error('insearchValue');
      },
    }, {
      toString() {
        return 1;
      },
    });
    assert.avoid('S15.5.4.11_A1_T13 #1 lead to throwing exception');
  } catch (error) {
    assert.same(error.message, 'insearchValue', 'S15.5.4.11_A1_T13 #2');
  }
  assert.same('ABB\u0041BABAB\u0037\u0037BBAA'.replace(new RegExp('77'), 1), 'ABBABABAB\u0031BBAA', 'S15.5.4.11_A1_T14');
  instance = Object(1100.00777001);
  instance.replace = String.prototype.replace;
  try {
    instance.replace({
      toString() {
        return /77/;
      },
    }, 1);
    assert.avoid('S15.5.4.11_A1_T15 #1 lead to throwing exception');
  } catch (error) {
    assert.true(error instanceof TypeError, 'S15.5.4.11_A1_T15 #2');
  }
  instance = Object(1100.00777001);
  instance.replace = String.prototype.replace;
  try {
    instance.replace(/77/, {
      toString() {
        return (a1, a2) => `${ a2 }z`;
      },
    });
    assert.avoid('S15.5.4.11_A1_T16 #1 lead to throwing exception');
  } catch (error) {
    assert.true(error instanceof TypeError, 'S15.5.4.11_A1_T16 #2');
  }
  assert.same('asdf'.replace(RegExp('', 'g'), '1'), '1a1s1d1f1', 'S15.5.4.11_A1_T17');
  assert.same('She sells seashells by the seashore.'.replace(/sh/g, 'sch'), 'She sells seaschells by the seaschore.', 'S15.5.4.11_A2_T1');
  assert.same('She sells seashells by the seashore.'.replace(/sh/g, '$$sch'), 'She sells sea$schells by the sea$schore.', 'S15.5.4.11_A2_T2');
  assert.same('She sells seashells by the seashore.'.replace(/sh/g, '$&sch'), 'She sells seashschells by the seashschore.', 'S15.5.4.11_A2_T3');
  assert.same('She sells seashells by the seashore.'.replace(/sh/g, '$`sch'), 'She sells seaShe sells seaschells by the seaShe sells seashells by the seaschore.', 'S15.5.4.11_A2_T4');
  assert.same('She sells seashells by the seashore.'.replace(/sh/g, "$'sch"), 'She sells seaells by the seashore.schells by the seaore.schore.', 'S15.5.4.11_A2_T5');
  assert.same('She sells seashells by the seashore.'.replace(/sh/, 'sch'), 'She sells seaschells by the seashore.', 'S15.5.4.11_A2_T6');
  assert.same('She sells seashells by the seashore.'.replace(/sh/, '$$sch'), 'She sells sea$schells by the seashore.', 'S15.5.4.11_A2_T7');
  assert.same('She sells seashells by the seashore.'.replace(/sh/, '$&sch'), 'She sells seashschells by the seashore.', 'S15.5.4.11_A2_T8');
  assert.same('She sells seashells by the seashore.'.replace(/sh/, '$`sch'), 'She sells seaShe sells seaschells by the seashore.', 'S15.5.4.11_A2_T9');
  assert.same('She sells seashells by the seashore.'.replace(/sh/, "$'sch"), 'She sells seaells by the seashore.schells by the seashore.', 'S15.5.4.11_A2_T10');
  assert.same('uid=31'.replace(/(uid=)(\d+)/, '$1115'), 'uid=115', 'S15.5.4.11_A3_T1');
  assert.same('uid=31'.replace(/(uid=)(\d+)/, '$11A15'), 'uid=1A15', 'S15.5.4.11_A3_T3');
  assert.same('abc12 def34'.replace(/([a-z]+)(\d+)/, (a, b, c) => c + b), '12abc def34', 'S15.5.4.11_A4_T1');
  // eslint-disable-next-line regexp/optimal-quantifier-concatenation -- required for testing
  assert.same('aaaaaaaaaa,aaaaaaaaaaaaaaa'.replace(/^(a+)\1*,\1+$/, '$1'), 'aaaaa', 'S15.5.4.11_A5_T1');

  // https://github.com/zloirock/core-js/issues/471
  // eslint-disable-next-line regexp/no-useless-dollar-replacements, regexp/strict -- required for testing
  assert.same('{price} Retail'.replace(/{price}/g, '$25.00'), '$25.00 Retail');
  // eslint-disable-next-line regexp/prefer-escape-replacement-dollar-char -- required for testing
  assert.same('a'.replace(/(.)/, '$0'), '$0');

  assert.throws(() => ''.replace.call(Symbol('replace test'), /./, ''), 'throws on symbol context');

  if (DESCRIPTORS) assert.same('.a'.replace(new RegExp('a', 'y'), '.'), '.a', 'Replacement for y');
});

QUnit.test('String#replace resets lastIndex of a global regexp', assert => {
  // Firefox < 34, Safari 5.1 and IE8 do not reset it.
  const re = /a/g;
  re.lastIndex = 1;
  assert.same('aba'.replace(re, 'c'), 'cbc', 'replaces all matches');
  assert.same(re.lastIndex, 0, 'after a replacement');
  re.lastIndex = 1;
  assert.same('b'.replace(re, 'c'), 'b', 'no matches');
  assert.same(re.lastIndex, 0, 'without matches');
  re.lastIndex = undefined;
  'b'.replace(re, 'c');
  assert.same(re.lastIndex, 0, 'a falsy value');
  re.lastIndex = 1;
  assert.same('aba'.replace(re, { toString() { return String(re.lastIndex); } }), '1b1', 'after converting the template');
  assert.same(re.lastIndex, 0, 'after an object template');
  assert.same('aba'.replace(re, () => {
    re.lastIndex = 3;
    return 'b';
  }), 'bbb', 'a callback');
  assert.same(re.lastIndex, 3, 'keeps a value set by a callback');
  const single = /a/;
  single.lastIndex = 1;
  assert.same('aba'.replace(single, 'c'), 'cba', 'a non-global regexp');
  assert.same(single.lastIndex, 1, 'keeps lastIndex of a non-global regexp');
});

// Rhino 1.9.1-1.9.3 sets lastIndex to the end of the match before calling the replacer, or to 0 on a miss.
// https://github.com/mozilla/rhino/issues/2680
if (!RHINO) QUnit.test('String#replace and RegExp#@@replace preserve lastIndex without g or y', assert => {
  const re = /a/;
  re.lastIndex = 7;
  assert.same('aa'.replace(re, 'x'), 'xa');
  assert.same(re.lastIndex, 7, 'after a match');
  re.lastIndex = 7;
  assert.same(re[Symbol.replace]('aa', () => String(re.lastIndex)), '7a', 'inside the replacer');
  assert.same(re.lastIndex, 7, 'after the replacer');

  // Older V8 versions reset lastIndex on a miss in exec itself.
  re.lastIndex = 7;
  re.exec('bb');
  if (re.lastIndex === 7) {
    assert.same('bb'.replace(re, 'x'), 'bb');
    assert.same(re.lastIndex, 7, 'after a miss');
  }
});

QUnit.test('RegExp#@@replace appearance', assert => {
  const replace = /./[Symbol.replace];
  assert.isFunction(replace);
  // assert.name(replace, '[Symbol.replace]');
  assert.arity(replace, 2);
  assert.looksNative(replace);
  assert.nonEnumerable(RegExp.prototype, Symbol.replace);
});

QUnit.test('RegExp#@@replace basic behavior', assert => {
  assert.same(/([a-z]+)(\d+)/[Symbol.replace]('abc12 def34', (a, b, c) => c + b), '12abc def34');
});

QUnit.test('String#replace delegates to @@replace', assert => {
  const string = STRICT ? 'string' : Object('string');
  const number = STRICT ? 42 : Object(42);
  const object = {};
  object[Symbol.replace] = function (a, b) {
    return { a, b };
  };
  if (!RHINO_UNBOXES_STRING_RECEIVER) assert.same(string.replace(object, 42).a, string);
  assert.same(string.replace(object, 42).b, 42);
  assert.same(''.replace.call(number, object, 42).a, number);
  assert.same(''.replace.call(number, object, 42).b, 42);
  const regexp = /./;
  regexp[Symbol.replace] = function (a, b) {
    return { a, b };
  };
  if (!RHINO_UNBOXES_STRING_RECEIVER) assert.same(string.replace(regexp, 42).a, string);
  assert.same(string.replace(regexp, 42).b, 42);
  assert.same(''.replace.call(number, regexp, 42).a, number);
  assert.same(''.replace.call(number, regexp, 42).b, 42);
  if (DESCRIPTORS) {
    const tagged = { toString() { return 'b'; } };
    Object.defineProperty(tagged, Symbol.toStringTag, {
      get() { throw new Error('unexpected @@toStringTag access'); },
    });
    assert.same('abc'.replace(tagged, 'x'), 'axc', 'does not read @@toStringTag');
    const probed = { lastIndex: 0, toString() { return 'b'; } };
    Object.defineProperty(probed, 'unicodeSets', {
      get() { probed.toString = () => 'a'; },
    });
    assert.same('abc'.replace(probed, 'x'), 'axc', 'does not read `unicodeSets`');
  }
  // V8 5.0-5.9, Firefox 49 and Safari 10-13 call a null `@@replace`.
  const withNull = { toString() { return 'b'; } };
  withNull[Symbol.replace] = null;
  assert.same('abc'.replace(withNull, '-'), 'a-c', 'null @@replace falls back to string');
  // IE and pre-5.0 V8 still use the RegExp matcher with a null `@@replace`.
  const maskedRe = /b/;
  maskedRe[Symbol.replace] = null;
  assert.same('x/b/y'.replace(maskedRe, '!'), 'x!y', 'regexp with null @@replace coerces to literal string');
  // Node 0.12 and 4 skip replacement coercion on a failed search.
  let coerced = 0;
  const eagerReplacer = {
    toString() {
      coerced++;
      return '!';
    },
  };
  assert.same('abc'.replace('z', eagerReplacer), 'abc', 'non-matching replace keeps string');
  assert.same(coerced, 1, 'non-matching replace coerces replaceValue eagerly');
});

QUnit.test('RegExp#@@replace delegates to exec', assert => {
  function exec(...args) {
    execCalled = true;
    return /./.exec.apply(this, args);
  }

  let execCalled = false;
  let re = /[ac]/;
  re.exec = exec;
  assert.deepEqual(re[Symbol.replace]('abc', 'f'), 'fbc');
  assert.true(execCalled);
  assert.same(re.lastIndex, 0);

  execCalled = false;
  re = /[ac]/g;
  re.exec = exec;
  assert.deepEqual(re[Symbol.replace]('abc', 'f'), 'fbf');
  assert.true(execCalled);
  assert.same(re.lastIndex, 0);

  re = /a/;
  // Not a function, should be ignored
  re.exec = 3;
  assert.deepEqual(re[Symbol.replace]('abc', 'f'), 'fbc');

  re = /a/;
  // Does not return an object, should throw
  re.exec = () => 3;
  if (!RHINO_ACCEPTS_INVALID_EXEC_RESULT) assert.throws(() => re[Symbol.replace]('abc', 'f'));

  // ChakraCore can read `exec` again through an earlier core-js wrapper, even without `u`.
  if (GLOBAL.process?.jsEngine === 'chakracore') {
    let reads = 0;
    re = /b/g;
    Object.defineProperty(re, 'exec', { get() {
      reads++;
      return RegExp.prototype.exec;
    } });
    assert.same('abc'.replace(re, '-'), 'a-c');
    assert.same(reads, 2, 'one exec lookup per attempt');
  }
});

QUnit.test('RegExp#@@replace correctly handles substitutions', assert => {
  const re = /./;
  re.exec = function () {
    const result = ['23', '7'];
    result.groups = { '!!!': '7' };
    result.index = 1;
    return result;
  };
  // eslint-disable-next-line regexp/no-useless-dollar-replacements -- false positive
  assert.same('1234'.replace(re, '$1'), '174');
  // eslint-disable-next-line regexp/no-useless-dollar-replacements -- required for testing
  assert.same('1234'.replace(re, '$<!!!>'), '174');
  assert.same('1234'.replace(re, '$`'), '114');
  assert.same('1234'.replace(re, "$'"), '144');
  assert.same('1234'.replace(re, '$$'), '1$4');
  assert.same('1234'.replace(re, '$&'), '1234');
  // eslint-disable-next-line regexp/prefer-escape-replacement-dollar-char -- required for testing
  assert.same('1234'.replace(re, '$x'), '1$x4');
  // eslint-disable-next-line regexp/prefer-escape-replacement-dollar-char -- required for testing
  assert.same('1234'.replace(re, '$'), '1$4', 'trailing $');
  // eslint-disable-next-line regexp/no-useless-dollar-replacements -- false positive
  assert.same('1234'.replace(re, '$01'), '174', 'two-digit reference with a leading zero');
  // eslint-disable-next-line regexp/no-useless-dollar-replacements -- false positive
  assert.same('1234'.replace(re, '$10'), '1704', 'two digits exceeding the number of captures');
  // eslint-disable-next-line regexp/no-useless-dollar-replacements -- required for testing
  assert.same('1234'.replace(re, '$2'), '1$24', 'a reference exceeding the number of captures');
  // eslint-disable-next-line regexp/prefer-escape-replacement-dollar-char -- required for testing
  assert.same('1234'.replace(re, '$<x$&'), '1$<x234', 'unclosed $<');

  let args;
  assert.same('1234'.replace(re, (...$args) => {
    args = $args;
    return 'x';
  }), '1x4');
  assert.deepEqual(args, ['23', '7', 1, '1234', { '!!!': '7' }]);
});

if (DESCRIPTORS) QUnit.test('RegExp#@@replace reads the length of a custom match before its captures', assert => {
  // Rhino 1.9.1-1.9.3 uses the polyfill for global sticky regexps.
  // eslint-disable-next-line sonarjs/stateful-regex -- testing
  const re = RegExp('a', 'gy');
  const reads = [];
  let match = { 0: 'a', 2: 'c' };
  Object.defineProperties(match, {
    length: { get() { reads.push('length'); return 2.5; } },
    index: { get() { reads.push('index'); return 0; } },
    1: { get() { reads.push('capture'); return 'b'; } },
  });
  re.exec = () => {
    const result = match;
    match = null;
    return result;
  };
  assert.same(re[Symbol.replace]('a', '[$1|$2]'), '[b|$2]');
  assert.arrayEqual(reads, ['length', 'index', 'capture']);
  match = ['a', Symbol('capture')];
  assert.throws(() => re[Symbol.replace]('a', 'x'), TypeError, 'a symbol capture cannot be converted to a string');
});

QUnit.test('RegExp#@@replace passes captures to the replacer as separate arguments', assert => {
  // IE8 passes unmatched captures as empty strings and does not support sticky regexps.
  // Rhino 1.9.1-1.9.3 uses the polyfill for global sticky regexps.
  // eslint-disable-next-line sonarjs/stateful-regex -- testing
  const regexps = DESCRIPTORS ? [/a(b)(z)?/, RegExp('a(b)(z)?', 'gy')] : [/(a)(b)/];
  const expected = DESCRIPTORS ? ['ab', 'b', undefined, 0, 'abc'] : ['ab', 'a', 'b', 0, 'abc'];
  let args;
  function replacer(...$args) {
    args = $args;
    return 'x';
  }
  for (const re of regexps) {
    assert.same(withNonSpreadableArrays(() => 'abc'.replace(re, replacer)), 'xc');
    assert.arrayEqual(args, expected, 'does not depend on Array.prototype[@@isConcatSpreadable]');
    checkNoArraySpecies(assert, () => 'abc'.replace(re, replacer));
  }
});

QUnit.test('RegExp#@@replace collects custom matches before calling the replacer', assert => {
  const re = /x/g;
  let calls = 0;
  re.exec = () => {
    calls++;
    if (calls === 1) return { 0: 'a', index: 0, length: 1 };
    if (calls === 2) return { 0: 'c', index: 2, length: 1 };
    return null;
  };
  assert.same('abc'.replace(re, match => {
    assert.same(calls, 3);
    return match.toUpperCase();
  }), 'AbC');
});

QUnit.test('RegExp#@@replace global+unicode empty match at string end', assert => {
  // eslint-disable-next-line regexp/no-empty-group -- testing
  assert.same('abc'.replace(/(?:)/gu, '-'), '-a-b-c-', 'does not infinite loop on global+unicode empty match');
  // ChakraCore and JSC before Safari 16.5 / Bun 0.7.1 can split surrogate pairs after empty Unicode matches.
  let unicodeRe;
  try {
    // avoid Babel stripping the `u` flag from a regex literal
    // eslint-disable-next-line regexp/no-empty-group -- testing
    unicodeRe = RegExp('(?:)', 'gu');
  } catch { /* no native u flag */ }
  if (unicodeRe) {
    assert.same('\uD83D\uDE00'.replace(unicodeRe, '-'), '-\uD83D\uDE00-', 'advances past surrogate pair on string replacement');
    assert.same('\uD83D\uDE00'.replace(unicodeRe, () => '-'), '-\uD83D\uDE00-', 'advances past surrogate pair on functional replacement');
    // JSC has a separate path for empty replacements, fixed in Safari 18.0 and Bun 1.1.1.
    const pair = '\uD83D\uDE00';
    const removal = RegExp('^|.', 'gu');
    let conversions = 0;
    const empty = { toString() {
      conversions++;
      return '';
    } };
    assert.same(pair.replace(removal, ''), pair, 'removal after an empty match');
    assert.same(pair.replace(removal, empty), pair, 'replacement coerced to an empty string');
    assert.same(conversions, 1, 'replacement converted once');
    assert.same(pair.replace(removal, () => ''), pair, 'functional removal');
  }
});

QUnit.test('String#replace with emulated RegExp features', assert => {
  if (DESCRIPTORS) {
    assert.same('a\nb'.replace(RegExp('a.b', 's'), 'X'), 'X', 'dotAll');
    assert.same('a\nb a\nb'.replace(RegExp('a.b', 'gs'), 'X'), 'X X', 'dotAll, global');
    assert.same('bab'.replace(Object.freeze(RegExp('a.', 's')), 'X'), 'bX', 'dotAll, frozen');
    assert.same('ba'.replace(RegExp('a', 'y'), 'X'), 'ba', 'sticky');
    // Safari and Bun < 1.4.0 ignore lastIndex for non-global sticky replacements.
    const sticky = RegExp('a', 'y');
    sticky.lastIndex = 1;
    assert.same('aa'.replace(sticky, 'b'), 'ab', 'non-global sticky respects lastIndex');
    assert.same(sticky.lastIndex, 2, 'non-global sticky updates lastIndex on hit');
    sticky.lastIndex = 1;
    assert.same('aa'.replace(sticky, () => 'b'), 'ab', 'non-global sticky functional replacer respects lastIndex');
    assert.same(sticky.lastIndex, 2, 'non-global sticky functional replacer updates lastIndex on hit');
    sticky.lastIndex = 2;
    assert.same('aa'.replace(sticky, 'b'), 'aa', 'non-global sticky miss keeps string');
    assert.same(sticky.lastIndex, 0, 'non-global sticky resets lastIndex on miss');
    // Rhino 1.9.1-1.9.3 starts global sticky replacements at lastIndex.
    // eslint-disable-next-line sonarjs/stateful-regex -- testing
    const gy = RegExp('a', 'gy');
    gy.lastIndex = 1;
    assert.same('aa'.replace(gy, 'b'), 'bb', 'global sticky ignores initial lastIndex');
    assert.same(gy.lastIndex, 0, 'global sticky resets lastIndex');
    gy.lastIndex = 1;
    assert.same('aa'.replace(gy, () => 'b'), 'bb', 'global sticky functional replacer ignores initial lastIndex');
    assert.same(gy.lastIndex, 0, 'global sticky functional replacer resets lastIndex');
    gy.lastIndex = 1;
    assert.same(gy[Symbol.replace]('aa', 'b'), 'bb', 'global sticky @@replace ignores initial lastIndex');
    assert.same(gy.lastIndex, 0, 'global sticky @@replace resets lastIndex');
    let gvRe, gvyRe;
    try {
      // eslint-disable-next-line regexp/no-empty-group -- testing
      gvRe = RegExp('(?:)', 'gv');
      // eslint-disable-next-line regexp/no-empty-group, sonarjs/stateful-regex -- testing
      gvyRe = RegExp('(?:)', 'gvy');
    } catch { /* no native v flag */ }
    // Bun 0.6.x and 0.7.0 split surrogate pairs even without the sticky flag.
    // Earlier tests patch and restore RegExp.prototype.exec, which can also disable the V8 fast path.
    if (gvyRe && !V8_REPLACE_UNICODE_SETS_BUG && !/^0\.(?:[0-6]\.|7\.0$)/.test(GLOBAL.process?.versions?.bun)) {
      assert.same('\uD83D\uDE00'.replace(gvRe, '-'), '-\uD83D\uDE00-', 'global unicodeSets preserves surrogate pair');
      assert.same('\uD83D\uDE00'.replace(gvRe, '[$&]'), '[]\uD83D\uDE00[]', 'unicodeSets with a substitution');
      gvRe.lastIndex = 1;
      assert.same('\uD83D\uDE00'.replace(gvRe, { toString() { return '-'; } }), '-\uD83D\uDE00-', 'unicodeSets with an object replacement');
      assert.same(gvRe.lastIndex, 0, 'unicodeSets resets lastIndex');
      assert.same('\uD83D\uDE00'.replace(gvRe, () => '-'), '-\uD83D\uDE00-', 'unicodeSets with a functional replacement');
      // eslint-disable-next-line regexp/no-useless-set-operand -- testing the `v` syntax
      assert.same('AB\uD83D\uDE00'.replace(RegExp('[[ab]&&b]|(?=\uD83D\uDE00)', 'giv'), '[$&]'), 'A[B][]\uD83D\uDE00', 'unicodeSets with a set operation and other flags');
      assert.same('\uD83D\uDE00'.replace(gvyRe, '-'), '-\uD83D\uDE00-', 'global sticky unicodeSets preserves surrogate pair');
      // eslint-disable-next-line es/no-nonstandard-regexp-prototype-properties -- required for testing
      gvRe.label = 'empty';
      assert.same('\uD83D\uDE00'.replace(gvRe, '[$&]'), '[]\uD83D\uDE00[]', 'unicodeSets with an own property');
      const regexpLike = Object.create(RegExp.prototype);
      regexpLike.lastIndex = 0;
      regexpLike[Symbol.replace] = () => 'custom';
      assert.same('a'.replace(regexpLike, 'b'), 'custom', 'object with `RegExp.prototype` and own @@replace');
      const ownExecRe = RegExp('a', 'gv');
      Object.defineProperty(ownExecRe, 'exec', {
        configurable: true,
        get() {
          delete this.exec;
          return () => null;
        },
      });
      assert.same('a'.replace(ownExecRe, '$$'), 'a', 'unicodeSets with an own `exec` getter');
      const ownIgnoreCaseRe = RegExp('a', 'v');
      let reads = 0;
      Object.defineProperty(ownIgnoreCaseRe, 'ignoreCase', {
        get() {
          if (reads++) throw new Error('unexpected second `ignoreCase` access');
          return false;
        },
      });
      assert.same('aa'.replace(ownIgnoreCaseRe, '$$'), '$a', 'unicodeSets reads `flags` once');
      // Safari 17-18.6 and Bun 0.7.1-1.2.2 split pairs in @@replace, but not in String#replace.
      Object.setPrototypeOf(gvRe, Object.create(RegExp.prototype));
      assert.same('\uD83D\uDE00'.replace(gvRe, '-'), '-\uD83D\uDE00-', 'unicodeSets with a different prototype');
    }
    if (PROTO) {
      Object.setPrototypeOf(sticky, Object.create(RegExp.prototype));
      sticky.lastIndex = 1;
      assert.same('aa'.replace(sticky, 'b'), 'ab', 'sticky with a different prototype');
      assert.same(sticky.lastIndex, 2, 'sticky with a different prototype updates lastIndex');
    }
  }
  const { exec } = RegExp.prototype;
  let calls = 0;
  let lastMatch;
  // eslint-disable-next-line no-extend-native -- required for testing
  RegExp.prototype.exec = function (string) {
    calls++;
    return exec.call(this, string);
  };
  try {
    'a'.replace(/a/, '[$&]');
    // eslint-disable-next-line regexp/no-legacy-features -- required for testing
    lastMatch = RegExp.lastMatch;
  } finally {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype.exec = exec;
  }
  assert.same(calls, 1, 'calls a patched RegExp#exec');
  if ('lastMatch' in RegExp) assert.same(lastMatch, 'a', 'keeps the legacy static RegExp properties');
});
