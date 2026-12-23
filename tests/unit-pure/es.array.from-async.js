import { createAsyncIterable, createIterable/* , createIterator */ } from '../helpers/helpers.js';
import { DESCRIPTORS, FREEZES_ARRAY_LENGTH, FREEZING, HAS_FALSY_CALLABLE, MAX_SAFE_INTEGER, STRICT, STRICT_THIS } from '../helpers/constants.js';

import Promise from 'core-js-pure/es/promise';
import fromAsync from 'core-js-pure/es/array/from-async';
// import Iterator from 'core-js-pure/actual/iterator';

import ITERATOR from 'core-js-pure/es/symbol/iterator';
import ASYNC_ITERATOR from 'core-js-pure/es/symbol/async-iterator';
import defineProperties from 'core-js-pure/es/object/define-properties';
import defineProperty from 'core-js-pure/es/object/define-property';
import freeze from 'core-js-pure/es/object/freeze';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import preventExtensions from 'core-js-pure/es/object/prevent-extensions';
import isArray from 'core-js-pure/es/array/is-array';
import isConstructor from 'core-js-pure/full/function/is-constructor';
import map from 'core-js-pure/es/array/virtual/map';

QUnit.test('Array.fromAsync', assert => {
  assert.isFunction(fromAsync);
  assert.arity(fromAsync, 1);
  assert.name(fromAsync, 'fromAsync');

  let counter = 0;
  // eslint-disable-next-line prefer-arrow-callback -- constructor
  fromAsync.call(function () {
    counter++;
    return [];
  }, { length: 0 });

  assert.same(counter, 1, 'proper number of constructor calling');

  function C() { /* empty */ }

  // const closableIterator = createIterator([1], {
  //   return() { this.closed = true; return { value: undefined, done: true }; },
  // });

  return fromAsync(createAsyncIterable([1, 2, 3]), it => it ** 2).then(it => {
    assert.arrayEqual(it, [1, 4, 9], 'async iterable and mapfn');
    return fromAsync(createAsyncIterable([1]), function (arg, index) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(index, 0, 'index');
    });
  }).then(() => {
    return fromAsync(createAsyncIterable([1, 2, 3]));
  }).then(it => {
    assert.arrayEqual(it, [1, 2, 3], 'async iterable without mapfn');
    return fromAsync(createIterable([1, 2, 3]), arg => arg ** 2);
  }).then(it => {
    assert.arrayEqual(it, [1, 4, 9], 'iterable and mapfn');
    return fromAsync(createIterable([1, 2, 3]), arg => Promise.resolve(arg ** 2));
  }).then(it => {
    assert.arrayEqual(it, [1, 4, 9], 'iterable and async mapfn');
    return fromAsync(createIterable([1]), function (arg, index) {
      assert.same(this, STRICT_THIS, 'this');
      assert.same(arguments.length, 2, 'arguments length');
      assert.same(arg, 1, 'argument');
      assert.same(index, 0, 'index');
    });
  }).then(() => {
    return fromAsync(createIterable([1, 2, 3]));
  }).then(it => {
    assert.arrayEqual(it, [1, 2, 3], 'iterable and without mapfn');
    return fromAsync([1, Promise.resolve(2), 3]);
  }).then(it => {
    assert.arrayEqual(it, [1, 2, 3], 'array');
    return fromAsync('123');
  }).then(it => {
    assert.arrayEqual(it, ['1', '2', '3'], 'string');
    return fromAsync('𠮷𠮷𠮷');
  }).then(it => {
    assert.arrayEqual(it, ['𠮷', '𠮷', '𠮷'], 'string with surrogate pairs');
    return fromAsync.call(C, [1]);
  }).then(it => {
    assert.true(it instanceof C, 'subclassable');
    return fromAsync({ length: 1, 0: 1 });
  }).then(it => {
    assert.arrayEqual(it, [1], 'non-iterable');
    return fromAsync(createIterable([1]), () => { throw 42; });
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
    // sync iterable: return() should be called through AsyncFromSyncIterator on early termination
    const closable = createIterable([1, 2, 3], {
      return() {
        closable.closed = true;
        return { value: undefined, done: true };
      },
    });
    return fromAsync(closable, item => {
      if (item === 2) throw 42;
      return item;
    }).then(() => {
      assert.avoid();
    }, err => {
      assert.same(err, 42, 'sync iterable: rejection on callback error');
      assert.true(closable.closed, 'sync iterable: return() called on early termination');
    });
  });
  /* Tests are temporarily disabled due to the lack of proper async feature detection in native implementations.
  .then(() => {
    return fromAsync(Iterator.from(closableIterator), () => { throw 42; });
  }).then(() => {
    assert.avoid();
  }, error => {
    assert.same(error, 42, 'rejection on a callback error');
    assert.true(closableIterator.closed, 'closes sync iterator on promise rejection');
  }); */
});

QUnit.test('Array.fromAsync, rejection on validation errors', assert => {
  const promises = [];

  // promise callbacks convert synchronous errors to rejections, so call the method outside of them
  function rejects(promise, message) {
    assert.true(promise instanceof Promise, `${ message }: returns a promise`);
    promises.push(promise.then(() => assert.avoid(message), error => assert.true(error instanceof TypeError, message)));
  }

  rejects(fromAsync(undefined, () => { /* empty */ }), 'undefined source');
  rejects(fromAsync(null, () => { /* empty */ }), 'null source');
  rejects(fromAsync([1], null), 'null mapper');
  rejects(fromAsync([1], {}), 'non-callable mapper');

  if (DESCRIPTORS) {
    const source = defineProperty({}, ASYNC_ITERATOR, { get() { assert.avoid('the mapper is validated before the source'); } });
    rejects(fromAsync(source, {}), 'non-callable mapper and an observable source');
  }

  return Promise.all(promises);
});

if (HAS_FALSY_CALLABLE) QUnit.test('Array.fromAsync, document.all as the mapper', assert => {
  return fromAsync({ 0: 0, length: 1 }, document.all).then(result => {
    assert.deepEqual(result, [document.all(0, 0)], 'calls document.all on an array-like object');
  });
});

QUnit.test('Array.fromAsync, array-like length and mapping', assert => {
  const arrayLike = { 0: Promise.resolve(1), 1: 2, length: 2 };
  const receiver = {};
  function C(length) {
    assert.same(arguments.length, 1, 'one constructor argument');
    assert.same(length, 2, 'constructor receives the initial length');
    arrayLike.length = 3;
    arrayLike[2] = 3;
  }
  return fromAsync.call(C, arrayLike, function (value, index) {
    assert.same(this, receiver, 'mapper receiver');
    assert.same(value, index + 1, 'element is awaited');
    return Promise.resolve(value * 2);
  }, receiver).then(result => {
    assert.true(result instanceof C, 'custom constructor');
    assert.same(result.length, 2, 'initial length is preserved');
    assert.same(result[0], 2, 'mapped value is awaited');
    assert.same(result[1], 4);
    assert.false(2 in result, 'does not visit added elements');
  });
});

if (DESCRIPTORS) QUnit.test('Array.fromAsync, array-like length is read once', assert => {
  const log = [];
  const arrayLike = defineProperty({ 0: 1 }, 'length', {
    get() {
      log.push('length');
      return 1;
    },
  });
  function C() {
    log.push('construct');
  }
  return fromAsync.call(C, arrayLike).then(result => {
    assert.arrayEqual(log, ['length', 'construct']);
    assert.same(result[0], 1);
    assert.same(result.length, 1);
  });
});

QUnit.test('Array.fromAsync, array-like length conversion', assert => {
  return Promise.all(map.call([
    [undefined, []],
    [NaN, []],
    [-4294967295, []],
    ['2', [1, 2]],
    [1.9, [1]],
  ], ([length, expected]) => {
    const arrayLike = { 0: 1, 1: 2, length };
    function C(value) {
      assert.same(value, expected.length, `${ length }: constructor argument`);
    }
    return Promise.all([
      fromAsync(arrayLike).then(result => {
        assert.deepEqual(result, expected, `${ length }: array`);
      }),
      fromAsync.call(C, arrayLike).then(result => {
        assert.true(result instanceof C, `${ length }: custom constructor`);
        assert.same(result.length, expected.length, `${ length }: result length`);
        assert.arrayEqual(result, expected, `${ length }: elements`);
        assert.false(expected.length in result, `${ length }: no extra elements`);
      }),
    ]);
  }));
});

QUnit.test('Array.fromAsync, array-like length limits', assert => {
  let received;
  function C(value) {
    received = value;
    throw new Error('constructor');
  }
  // Keep the regression bounded if the length is not checked.
  function mapper() { throw new Error('mapper'); }
  return Promise.all([
    fromAsync({ 0: 1, length: 2 ** 32 }, mapper).then(() => {
      assert.avoid();
    }, error => {
      assert.true(error instanceof RangeError, 'exceeds the maximum array length');
    }),
    fromAsync.call(C, { 0: 1, length: Infinity }, mapper).then(() => {
      assert.avoid();
    }, () => {
      assert.same(received, MAX_SAFE_INTEGER, 'clamps to the maximum safe integer');
    }),
  ]);
});

QUnit.test('Array.fromAsync, non-iterable primitives', assert => {
  return Promise.all(map.call([0, false], value => fromAsync(value).then(result => {
    assert.deepEqual(result, [], `${ value }`);
  })));
});

QUnit.test('Array.fromAsync, array-like with a missing element', assert => {
  const calls = [];
  function mapper(value, index) {
    calls.push([value, index]);
    return value;
  }
  return Promise.all(map.call([undefined, mapper], mapfn => fromAsync({ 1: 2, length: 2 }, mapfn).then(result => {
    assert.true(Object.prototype.hasOwnProperty.call(result, 0), 'creates an own property for the missing element');
    assert.deepEqual(result, [undefined, 2]);
  }))).then(() => {
    assert.deepEqual(calls, [[undefined, 0], [2, 1]], 'calls the mapper for the missing element');
  });
});

QUnit.test('Array.fromAsync, array-like awaits primitive mapper results', assert => {
  const arrayLike = { 0: 1, 1: 2, length: 2 };
  return fromAsync(arrayLike, (value, index) => {
    if (index === 0) Promise.resolve().then(() => { arrayLike[1] = 3; });
    return value;
  }).then(result => {
    assert.arrayEqual(result, [1, 3], 'awaits the mapper result before reading the next element');
  });
});

QUnit.test('Array.fromAsync, array-like element and mapper errors', assert => {
  const error = new Error('array-like');
  return Promise.all(map.call([
    ['rejected element', Promise.reject(error)],
    ['rejected element with a mapper', Promise.reject(error), () => assert.avoid('mapper is called')],
    ['mapper exception', 1, () => { throw error; }],
    ['mapper rejection', 1, () => Promise.reject(error)],
  ], ([name, element, mapfn]) => {
    const arrayLike = { 0: element, length: 2 };
    if (DESCRIPTORS) defineProperty(arrayLike, 1, { get() { assert.avoid(`${ name }: next element is read`); } });
    return fromAsync(arrayLike, mapfn).then(() => {
      assert.avoid(name);
    }, error_ => {
      assert.same(error_, error, name);
    });
  }));
});

if (DESCRIPTORS) QUnit.test('Array.fromAsync, array-like getter error', assert => {
  const error = new Error('getter');
  const arrayLike = defineProperties({ 0: 1, length: 3 }, {
    // The first element is read inside the promise constructor, which would hide a missed exception.
    1: { get() { throw error; } },
    2: { get() { assert.avoid('next element is read'); } },
  });
  return fromAsync(arrayLike).then(() => {
    assert.avoid();
  }, error_ => {
    assert.same(error_, error);
  });
});

if (DESCRIPTORS) QUnit.test('Array.fromAsync, the async iteration protocol takes precedence', assert => {
  const source = defineProperty(createAsyncIterable([1, 2]), ITERATOR, {
    get() { assert.avoid('`Symbol.iterator` is read'); },
  });
  return fromAsync(source).then(result => {
    assert.deepEqual(result, [1, 2]);
  });
});

QUnit.test('Array.fromAsync, fallback to the sync iteration protocol', assert => {
  return Promise.all(map.call([undefined, null], method => {
    const source = createIterable([1, 2]);
    source[ASYNC_ITERATOR] = method;
    return fromAsync(source).then(result => {
      assert.deepEqual(result, [1, 2], `${ method }`);
    });
  }));
});

QUnit.test('Array.fromAsync, values of an async iterator are not awaited', assert => {
  const value = Promise.resolve(1);
  return Promise.all([
    fromAsync(createAsyncIterable([value])).then(result => {
      assert.same(result[0], value, 'without a mapper');
    }),
    fromAsync(createAsyncIterable([value]), it => {
      assert.same(it, value, 'mapper argument');
      return Promise.resolve(2);
    }).then(result => {
      assert.deepEqual(result, [2], 'the mapper result is awaited');
    }),
  ]);
});

QUnit.test('Array.fromAsync, a primitive step of an async iterator is awaited', assert => {
  let called = 0;
  const result = fromAsync(createAsyncIterable([], {
    // Keep the regression bounded if a primitive step is accepted.
    next: () => called++ ? { done: true } : 1,
  }));
  return Promise.race([result, Promise.resolve('fallback')]).then(value => {
    assert.same(value, 'fallback');
  });
});

for (const [name, symbol, create] of [
  ['sync', ITERATOR, createIterable],
  ['async', ASYNC_ITERATOR, createAsyncIterable],
]) {
  QUnit.test(`Array.fromAsync, ${ name } iterator awaits primitive mapper results`, assert => {
    const values = [1, 2];
    return fromAsync(create(values), (value, index) => {
      if (index === 0) Promise.resolve().then(() => { values[1] = 3; });
      return value;
    }).then(result => {
      assert.arrayEqual(result, [1, 3], 'awaits the mapper result before reading the next element');
    });
  });

  QUnit.test(`Array.fromAsync, ${ name } iterator method errors`, assert => {
    function C() { assert.avoid('constructor is called'); }
    return Promise.all(map.call([42, () => 1], method => {
      const message = typeof method == 'function' ? 'primitive iterator' : 'non-callable method';
      return fromAsync.call(C, { 0: 1, length: 1, [symbol]: method }).then(() => {
        assert.avoid(message);
      }, error => {
        assert.true(error instanceof TypeError, message);
      });
    }));
  });

  QUnit.test(`Array.fromAsync, ${ name } iterator, mapper receiver`, assert => {
    const receiver = {};
    return fromAsync(create([1]), function (value) {
      assert.same(this, receiver);
      return value;
    }, receiver).then(result => {
      assert.deepEqual(result, [1]);
    });
  });

  if (DESCRIPTORS) QUnit.test(`Array.fromAsync, ${ name } iterator initialization`, assert => {
    const log = [];
    const iterator = defineProperty({}, 'next', {
      get() {
        log.push('next');
        return () => ({ done: true });
      },
      configurable: true,
    });
    const iterable = {
      [symbol]() {
        log.push('iterator');
        return iterator;
      },
    };
    function C() {
      log.push('construct');
      assert.same(arguments.length, 0, 'no constructor arguments');
      defineProperty(iterator, 'next', {
        value() { assert.avoid('next method was already captured'); },
      });
    }
    return fromAsync.call(C, iterable).then(result => {
      assert.arrayEqual(log, ['iterator', 'next', 'construct']);
      assert.same(result.length, 0);
    });
  });

  if (DESCRIPTORS) QUnit.test(`Array.fromAsync, ${ name } iterator, \`then\` of the result is read once`, assert => {
    let reads = 0;
    function C() {
      defineProperty(this, 'then', { get() { reads++; } });
    }
    return fromAsync.call(C, create([1])).then(result => {
      assert.same(result[0], 1);
      assert.same(reads, 1);
    });
  });

  QUnit.test(`Array.fromAsync, ${ name } iterator step errors`, assert => {
    const phases = ['next', 'primitive'];
    if (DESCRIPTORS) phases.push('done', 'value');
    if (name === 'async') phases.push('rejection');
    return Promise.all(map.call(phases, phase => {
      let called = 0;
      let closed = 0;
      const error = new Error(phase);
      const iterable = create([], {
        next() {
          // Keep the regression bounded if an invalid step is accepted.
          if (called++) return { done: true };
          if (phase === 'next') throw error;
          if (phase === 'primitive') return name === 'async' ? Promise.resolve(1) : 1;
          if (phase === 'rejection') return Promise.reject(error);
          return defineProperty({ done: false }, phase, { get() { throw error; } });
        },
        return() {
          closed++;
          return { done: true };
        },
      });
      return fromAsync(iterable).then(() => {
        assert.avoid(phase);
      }, error_ => {
        if (phase === 'primitive') assert.true(error_ instanceof TypeError, phase);
        else assert.same(error_, error, phase);
        assert.same(called, 1, `${ phase }: stops on the first step`);
        assert.same(closed, 0, `${ phase }: source is not closed`);
      });
    }));
  });

  QUnit.test(`Array.fromAsync, ${ name } iterator is not closed on normal completion`, assert => {
    let closed = 0;
    return fromAsync(create([1, 2], {
      return() {
        closed++;
        return { done: true };
      },
    })).then(result => {
      assert.arrayEqual(result, [1, 2]);
      assert.same(closed, 0, 'source is not closed');
    });
  });

  QUnit.test(`Array.fromAsync, ${ name } iterator awaits cleanup on mapper errors`, assert => {
    return Promise.all(map.call(['exception', 'rejection'], phase => {
      let closed = 0;
      let cleaned = false;
      const error = new Error(phase);
      const iterable = create([1, 2], {
        return() {
          closed++;
          const cleanup = new Promise(resolve => setTimeout(() => {
            cleaned = true;
            resolve({ done: true });
          }, 0));
          return name === 'async' ? cleanup : { value: cleanup, done: true };
        },
      });
      return fromAsync(iterable, () => {
        if (phase === 'exception') throw error;
        return Promise.reject(error);
      }).then(() => {
        assert.avoid(phase);
      }, error_ => {
        assert.same(error_, error, phase);
        assert.same(closed, 1, `${ phase }: closed only once`);
        assert.true(cleaned, `${ phase }: rejected after the cleanup`);
      });
    }));
  });

  QUnit.test(`Array.fromAsync, ${ name } iterator cleanup error`, assert => {
    return Promise.all(map.call(['exception', 'rejection', 'primitive', 'non-callable'], phase => {
      let closed = 0;
      const error = new Error('mapper');
      const cleanupError = new Error('cleanup');
      const iterable = create([1], {
        return: phase === 'non-callable' ? 1 : () => {
          // Keep the regression bounded in engines that retry failed cleanup.
          if (++closed > 1) return { done: true };
          if (phase === 'exception') throw cleanupError;
          if (phase === 'primitive') return 1;
          return name === 'async' ? Promise.reject(cleanupError) : { value: Promise.reject(cleanupError), done: true };
        },
      });
      return fromAsync(iterable, () => { throw error; }).then(() => {
        assert.avoid(phase);
      }, error_ => {
        assert.same(error_, error, `${ phase }: original error takes precedence`);
        assert.same(closed, phase === 'non-callable' ? 0 : 1, `${ phase }: closed only once`);
      });
    }));
  });
}

QUnit.test('Array.fromAsync, sync iterator is closed on a rejected element', assert => {
  let closed = 0;
  const error = new Error('element');
  return fromAsync(createIterable([Promise.reject(error)], {
    return() {
      closed++;
      return { done: true };
    },
  })).then(() => {
    assert.avoid();
  }, error_ => {
    assert.same(error_, error);
    assert.same(closed, 1, 'closed only once');
  });
});

for (const [name, create] of [
  ['array-like', elements => ({ 0: elements[0], length: elements.length })],
  ['sync iterable', createIterable],
  ['async iterable', createAsyncIterable],
]) {
  function createSource(elements) {
    const source = create(elements, {
      return() {
        source.closed++;
        return { done: true };
      },
    });
    source.closed = 0;
    return source;
  }

  QUnit.test(`Array.fromAsync, ${ name }, non-constructor receiver`, assert => {
    const receivers = [undefined, {}];
    if (!isConstructor.sham) receivers.push(Function.prototype.call);
    return Promise.all(map.call(receivers, receiver => fromAsync.call(receiver, createSource([1])).then(result => {
      assert.true(isArray(result), 'creates an array');
      assert.deepEqual(result, [1]);
    })));
  });

  QUnit.test(`Array.fromAsync, ${ name }, constructor error`, assert => {
    const source = createSource([1]);
    const error = new Error('constructor');
    function C() { throw error; }
    return fromAsync.call(C, source).then(() => {
      assert.avoid();
    }, error_ => {
      assert.same(error_, error);
      if (name !== 'array-like') {
        assert.true(source.received, 'after getting the iterator');
        assert.false(source.called, 'before the first step');
        assert.same(source.closed, 0, 'source is not closed');
      }
    });
  });

  if (DESCRIPTORS) QUnit.test(`Array.fromAsync, ${ name }, defines elements of the result`, assert => {
    function C() { /* empty */ }
    defineProperty(C.prototype, 0, { set() { assert.avoid('prototype setter'); } });
    return Promise.all(map.call([undefined, it => it], mapfn => fromAsync.call(C, createSource([1]), mapfn).then(result => {
      assert.deepEqual(getOwnPropertyDescriptor(result, 0), {
        value: 1,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    })));
  });

  if (DESCRIPTORS) QUnit.test(`Array.fromAsync, ${ name }, element definition error`, assert => {
    function C() {
      if (FREEZING) return preventExtensions({ length: 0 });
      defineProperty(this, 0, { value: 0 });
    }
    return Promise.all(map.call([undefined, it => it], mapfn => {
      const source = createSource([1]);
      return fromAsync.call(C, source, mapfn).then(() => {
        assert.avoid();
      }, error => {
        assert.true(error instanceof TypeError);
        if (name !== 'array-like') assert.same(source.closed, 1, 'source is closed once');
      });
    }));
  });

  if (DESCRIPTORS) QUnit.test(`Array.fromAsync, ${ name }, length write error`, assert => {
    const lengthError = new Error('length');
    function ThrowingLength() {
      defineProperty(this, 'length', { set() { throw lengthError; } });
    }
    function ReadOnlyLength() {
      defineProperty(this, 'length', { get() { return 0; } });
    }
    // Safari < 13 silently ignores writing to the read-only `length` of arrays
    function FrozenArray() { return freeze([]); }
    const constructors = [ThrowingLength];
    if (STRICT) constructors.push(ReadOnlyLength);
    if (STRICT && FREEZES_ARRAY_LENGTH) constructors.push(FrozenArray);
    return Promise.all(map.call(constructors, C => {
      const source = createSource([]);
      return fromAsync.call(C, source).then(() => {
        assert.avoid();
      }, error => {
        if (C === ThrowingLength) assert.same(error, lengthError);
        else assert.true(error instanceof TypeError);
        if (name !== 'array-like') {
          assert.true(source.called, 'after the last step');
          assert.same(source.closed, 0, 'finished source is not closed');
        }
      });
    }));
  });
}
