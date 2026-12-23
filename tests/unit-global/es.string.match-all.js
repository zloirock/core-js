import { DESCRIPTORS, FOREIGN_REGEXP, STRICT_CALL } from '../helpers/constants.js';
import { withForeignRegExp } from '../helpers/helpers.js';

QUnit.test('String#matchAll', assert => {
  const { matchAll } = String.prototype;
  const { assign } = Object;
  assert.isFunction(matchAll);
  assert.arity(matchAll, 1);
  assert.name(matchAll, 'matchAll');
  assert.looksNative(matchAll);
  assert.nonEnumerable(String.prototype, 'matchAll');
  assert.same(Object.getPrototypeOf('a'.matchAll(/a/g)), Object.getPrototypeOf('a'.matchAll('a')), 'same iterator prototype for regexp and string patterns');
  assert.deepEqual('a1b2'.matchAll(/\d/g).map(match => match[0]).toArray(), ['1', '2'], 'inherits iterator helpers');
  let data = ['aabc', { toString() { return 'aabc'; } }];
  for (const target of data) {
    const iterator = matchAll.call(target, /[ac]/g);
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
  let iterator = '1111a2b3cccc'.matchAll(/(\d)(\D)/g);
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
  // eslint-disable-next-line regexp/no-missing-g-flag -- required for testing
  assert.throws(() => '1111a2b3cccc'.matchAll(/(\d)(\D)/), TypeError);
  iterator = '1111a2b3cccc'.matchAll('(\\d)(\\D)');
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
    // eslint-disable-next-line regexp/no-empty-group -- required for testing
    unicodeSetsRe = RegExp('(?:)', 'gv');
  } catch { /* no native v flag */ }
  if (unicodeSetsRe) {
    for (const ownExec of [false, true]) {
      // An own property takes Firefox off the fast path even with an untouched RegExp prototype.
      if (ownExec) unicodeSetsRe.exec = null;
      iterator = '\uD83D\uDE00'.matchAll(unicodeSetsRe);
      assert.same(iterator.next().value.index, 0);
      assert.same(iterator.next().value.index, 2, 'advances past a surrogate pair with unicodeSets');
      assert.true(iterator.next().done);
    }
  }
  /* IE8- issue
  iterator = 'abc'.matchAll(/\B/g);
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
    assert.notThrows(() => ''.matchAll(target), `Not throws on ${ target } as the first argument`);
  }

  // Rhino 1.8.0-1.8.1 checks the RegExp brand even when `@@match` is false.
  const nonGlobal = /a/;
  nonGlobal[Symbol.match] = false;
  assert.deepEqual(Array.from(matchAll.call('aba', nonGlobal), match => match[0]), ['a'], 'false @@match skips the global flag check');

  // a regex-like argument without `@@matchAll` is converted to a string, not read as a regex
  const regExpLike = { flags: 'g', source: 'b', toString() { return 'a'; } };
  regExpLike[Symbol.match] = true;
  assert.deepEqual(Array.from(matchAll.call('ab', regExpLike), match => match[0]), ['a'], 'regex-like argument');

  // ChakraCore can interpret an object-valued source as another pattern or read `@@match` twice.
  const regExpMatchAll = RegExp.prototype[Symbol.matchAll];
  const pattern = { [Symbol.match]: true, flags: 'g', source: /b/ };
  assert.deepEqual(Array.from(regExpMatchAll.call(pattern, 'b /b/'), match => match[0]), ['/b/'], 'source is converted to a string');
  if (DESCRIPTORS) {
    let reads = 0;
    const receiver = { flags: 'g', toString() { return 'a'; } };
    Object.defineProperty(receiver, Symbol.match, {
      get() {
        reads++;
        return false;
      },
    });
    regExpMatchAll.call(receiver, 'a');
    assert.same(reads, 1, 'RegExp#@@matchAll reads @@match once');
  }

  // Rhino 1.8.0-1.8.1 ignores `Symbol.match` on ordinary objects.
  const nonGlobalLike = {
    [Symbol.match]: true,
    flags: 'i',
    [Symbol.matchAll]() { assert.avoid(); },
  };
  assert.throws(() => matchAll.call('ab', nonGlobalLike), TypeError, 'non-global regex-like throws');
  const nullFlagsLike = { [Symbol.match]: true, flags: null };
  assert.throws(() => matchAll.call('ab', nullFlagsLike), TypeError, 'regex-like with null flags throws');

  if (DESCRIPTORS && typeof Symbol == 'function' && !Symbol.sham) {
    const symbol = Symbol('matchAll test');
    assert.throws(() => matchAll.call(symbol, /./g), TypeError, 'throws on symbol context with regexp');
    assert.throws(() => matchAll.call(symbol, '.'), TypeError, 'throws on symbol context with string');
    assert.throws(() => matchAll.call('a', symbol), 'throws on symbol argument');
  }

  if (STRICT_CALL) {
    assert.throws(() => matchAll.call(null, /./g), TypeError, 'Throws on null as `this`');
    assert.throws(() => matchAll.call(undefined, /./g), TypeError, 'Throws on undefined as `this`');
  }
});

if (DESCRIPTORS) QUnit.test('String#matchAll copies named groups', assert => {
  // Named group literals do not parse in old engines.
  const re = RegExp('(?<number>\\d)(?<letter>\\D)', 'g');
  re.lastIndex = 2;
  const groups = Array.from('0x1a2b'.matchAll(re), match => match.groups);
  assert.deepEqual(groups, [{ number: '1', letter: 'a' }, { number: '2', letter: 'b' }]);
  assert.same(re.lastIndex, 2);

  re.constructor = {
    // eslint-disable-next-line object-shorthand -- constructor
    [Symbol.species]: function (pattern, flags) {
      assert.same(pattern, re);
      assert.same(flags, 'g');
      return new RegExp(pattern, flags);
    },
  };
  assert.same('0x1a'.matchAll(re).next().value.groups?.letter, 'a');
});

if (FOREIGN_REGEXP) QUnit.test('String#matchAll with a RegExp from another realm', assert => {
  withForeignRegExp(ForeignRegExp => {
    const re = new ForeignRegExp('b', 'gi');
    assert.deepEqual(Array.from('aBcb'.matchAll(re), match => match.index), [1, 3]);
    re.lastIndex = 2;
    assert.deepEqual(Array.from('aBcb'.matchAll(re), match => match.index), [3], 'starts from lastIndex');
    assert.same(re.lastIndex, 2, 'keeps lastIndex');
    assert.throws(() => 'abc'.matchAll(new ForeignRegExp('b')), TypeError, 'non-global');
    re[Symbol.matchAll] = null;
    assert.deepEqual(Array.from('/b/gi'.matchAll(re), match => match[0]), ['/b/gi'], 'null disables @@matchAll');
  });
});
