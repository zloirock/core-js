import { DESCRIPTORS, FOREIGN_REGEXP, STRICT_CALL } from '../helpers/constants.js';
import { withForeignRegExp } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import from from 'core-js-pure/es/array/from';
import assign from 'core-js-pure/es/object/assign';
import defineProperty from 'core-js-pure/es/object/define-property';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import getPrototypeOf from 'core-js-pure/es/object/get-prototype-of';
import matchAll from 'core-js-pure/es/string/match-all';

QUnit.test('String#matchAll', assert => {
  assert.isFunction(matchAll);
  assert.same(getPrototypeOf(matchAll('a', /a/g)), getPrototypeOf(matchAll('a', 'a')), 'same iterator prototype for regexp and string patterns');
  let data = ['aabc', { toString() {
    return 'aabc';
  } }];
  for (const target of data) {
    const iterator = matchAll(target, /[ac]/g);
    assert.isIterator(iterator);
    assert.isIterable(iterator);
    assert.deepEqual(iterator.next(), {
      value: assign(['a'], {
        input: 'aabc',
        index: 0,
      }),
      done: false,
    });
    assert.deepEqual(iterator.next(), {
      value: assign(['a'], {
        input: 'aabc',
        index: 1,
      }),
      done: false,
    });
    assert.deepEqual(iterator.next(), {
      value: assign(['c'], {
        input: 'aabc',
        index: 3,
      }),
      done: false,
    });
    assert.deepEqual(iterator.next(), {
      value: undefined,
      done: true,
    });
  }
  let iterator = matchAll('1111a2b3cccc', /(\d)(\D)/g);
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'RegExp String Iterator');
  assert.same(String(iterator), '[object RegExp String Iterator]');
  assert.deepEqual(iterator.next(), {
    value: assign(['1a', '1', 'a'], {
      input: '1111a2b3cccc',
      index: 3,
    }),
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: assign(['2b', '2', 'b'], {
      input: '1111a2b3cccc',
      index: 5,
    }),
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: assign(['3c', '3', 'c'], {
      input: '1111a2b3cccc',
      index: 7,
    }),
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
  assert.throws(() => matchAll('1111a2b3cccc', /(\d)(\D)/), TypeError);
  iterator = matchAll('1111a2b3cccc', '(\\d)(\\D)');
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.deepEqual(iterator.next(), {
    value: assign(['1a', '1', 'a'], {
      input: '1111a2b3cccc',
      index: 3,
    }),
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: assign(['2b', '2', 'b'], {
      input: '1111a2b3cccc',
      index: 5,
    }),
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: assign(['3c', '3', 'c'], {
      input: '1111a2b3cccc',
      index: 7,
    }),
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
  assert.deepEqual(iterator.next(), { value: undefined, done: true }, 'remains done');
  // Check a bounded number of steps since Firefox 116-147 can repeat the first match forever.
  let unicodeSetsRe;
  try {
    // eslint-disable-next-line es/no-regexp-v-flag, regexp/no-empty-group -- testing native support for the v flag
    unicodeSetsRe = RegExp('(?:)', 'gv');
  } catch { /* no native v flag */ }
  if (unicodeSetsRe) {
    for (const ownExec of [false, true]) {
      // An own property takes Firefox off the fast path even with an untouched RegExp prototype.
      if (ownExec) unicodeSetsRe.exec = null;
      iterator = matchAll('\uD83D\uDE00', unicodeSetsRe);
      assert.same(iterator.next().value.index, 0);
      assert.same(iterator.next().value.index, 2, 'advances past a surrogate pair with unicodeSets');
      assert.true(iterator.next().done);
    }
  }
  /* IE8- issue
  iterator = matchAll('abc', /\B/g);
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.deepEqual(iterator.next(), {
    value: assign([''], {
      input: 'abc',
      index: 1,
    }),
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: assign([''], {
      input: 'abc',
      index: 2,
    }),
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
  */
  data = [null, undefined, NaN, 42, {}, []];
  for (const target of data) {
    assert.notThrows(() => matchAll('', target), `Not throws on ${ target } as the first argument`);
  }

  // The pure polyfill used the regexp matcher even with a disabled `@@matchAll`.
  const maskedRe = /a/g;
  for (const method of [null, undefined]) {
    maskedRe[Symbol.matchAll] = method;
    assert.deepEqual(from(matchAll('a:/a/g:/a/g', maskedRe), match => match[0]), ['/a/g', '/a/g'], `${ method } @@matchAll falls back to string`);
  }

  // Rhino 1.8.0-1.8.1 checks the RegExp brand even when `@@match` is false.
  const nonGlobal = /a/;
  nonGlobal[Symbol.match] = false;
  assert.deepEqual(from(matchAll('aba', nonGlobal), match => match[0]), ['a'], 'false @@match skips the global flag check');

  // ChakraCore (EdgeHTML) stringifies the pattern when copying a RegExp with a false `@@match`.
  const globalRe = /a/g;
  globalRe[Symbol.match] = false;
  assert.deepEqual(from(matchAll('aba', globalRe), match => match[0]), ['a', 'a'], 'false @@match preserves the global pattern');

  // a regex-like argument without `@@matchAll` is converted to a string, not read as a regex
  const regExpLike = { flags: 'g', source: 'b', toString() { return 'a'; } };
  regExpLike[Symbol.match] = true;
  assert.deepEqual(from(matchAll('ab', regExpLike), match => match[0]), ['a'], 'regex-like argument');
  // Rhino 1.8.0-1.8.1 ignores `Symbol.match` on ordinary objects.
  const nonGlobalLike = {
    [Symbol.match]: true,
    flags: 'i',
    [Symbol.matchAll]() { assert.avoid(); },
  };
  assert.throws(() => matchAll('ab', nonGlobalLike), TypeError, 'non-global regex-like throws');
  const nullFlagsLike = { [Symbol.match]: true, flags: null };
  assert.throws(() => matchAll('ab', nullFlagsLike), TypeError, 'regex-like with null flags throws');

  const symbol = Symbol('matchAll test');
  assert.throws(() => matchAll(symbol, /./g), TypeError, 'throws on symbol context with regexp');
  assert.throws(() => matchAll(symbol, '.'), TypeError, 'throws on symbol context with string');

  if (!Symbol.sham) {
    assert.throws(() => matchAll('a', symbol), 'throws on symbol argument');
  }

  if (STRICT_CALL) {
    assert.throws(() => matchAll(null, /./g), TypeError, 'Throws on null as `this`');
    assert.throws(() => matchAll(undefined, /./g), TypeError, 'Throws on undefined as `this`');
  }
});

QUnit.test('String#matchAll copies the original RegExp pattern', assert => {
  const re = /b/g;
  if (DESCRIPTORS && !getOwnPropertyDescriptor(re, 'source')) {
    defineProperty(re, 'source', { get() { return assert.avoid('read public source'); } });
  }
  assert.same(matchAll('ab', re).next().value?.[0], 'b');
  re.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (pattern, flags) {
      assert.same(pattern, re);
      assert.same(flags, 'g');
      return /a/g;
    },
  };
  assert.same(matchAll('ab', re).next().value?.[0], 'a');
});

if (typeof RegExp.prototype[Symbol.matchAll] == 'function') QUnit.test('String#matchAll delegates string patterns to @@matchAll', assert => {
  const original = RegExp.prototype[Symbol.matchAll];
  try {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype[Symbol.matchAll] = function (string) {
      return [this.source, this.global, string];
    };
    assert.deepEqual(matchAll('abc', 'b'), ['b', true, 'abc']);
  } finally {
    // eslint-disable-next-line no-extend-native -- required for testing
    RegExp.prototype[Symbol.matchAll] = original;
  }
});

if (FOREIGN_REGEXP) QUnit.test('String#matchAll with a RegExp from another realm', assert => {
  withForeignRegExp(ForeignRegExp => {
    const re = new ForeignRegExp('b', 'gi');
    assert.deepEqual(from(matchAll('aBcb', re), match => match.index), [1, 3]);
    re.lastIndex = 2;
    assert.deepEqual(from(matchAll('aBcb', re), match => match.index), [3], 'starts from lastIndex');
    assert.same(re.lastIndex, 2, 'keeps lastIndex');
    assert.throws(() => matchAll('abc', new ForeignRegExp('b')), TypeError, 'non-global');
    re[Symbol.matchAll] = null;
    assert.deepEqual(from(matchAll('/b/gi', re), match => match[0]), ['/b/gi'], 'null disables @@matchAll');
  });
});
