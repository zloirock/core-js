/* eslint-disable prefer-rest-params -- required for testing */
import { DESCRIPTORS, GLOBAL, STRICT } from '../helpers/constants.js';
import { checkIteratorNextReadOnce, checkIteratorStepErrors, createIterable, createIterator, fromSource } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import defineProperty from 'core-js-pure/es/object/define-property';
import getIteratorMethod from 'core-js-pure/es/get-iterator-method';
import from from 'core-js-pure/es/array/from';
import isArray from 'core-js-pure/es/array/is-array';

QUnit.test('Array.from', assert => {
  assert.isFunction(from);
  assert.arity(from, 1);
  assert.name(from, 'from');
  let types = {
    'array-like': {
      length: '3',
      0: '1',
      1: '2',
      2: '3',
    },
    arguments: function () {
      return arguments;
    }('1', '2', '3'),
    array: ['1', '2', '3'],
    iterable: createIterable(['1', '2', '3']),
    string: '123',
  };
  for (const type in types) {
    const data = types[type];
    assert.arrayEqual(from(data), ['1', '2', '3'], `Works with ${ type }`);
    assert.arrayEqual(from(data, it => it ** 2), [1, 4, 9], `Works with ${ type } + mapFn`);
  }
  types = {
    'array-like': {
      length: 1,
      0: 1,
    },
    arguments: function () {
      return arguments;
    }(1),
    array: [1],
    iterable: createIterable([1]),
    string: '1',
  };
  for (const type in types) {
    const data = types[type];
    const context = {};
    assert.arrayEqual(from(data, function (value, key) {
      assert.same(this, context, `Works with ${ type }, correct callback context`);
      assert.same(value, type === 'string' ? '1' : 1, `Works with ${ type }, correct callback value`);
      assert.same(key, 0, `Works with ${ type }, correct callback key`);
      assert.same(arguments.length, 2, `Works with ${ type }, correct callback arguments number`);
      return 42;
    }, context), [42], `Works with ${ type }, correct result`);
  }
  const primitives = [false, true, 0];
  for (const primitive of primitives) {
    assert.arrayEqual(from(primitive), [], `Works with ${ primitive }`);
  }
  assert.throws(() => from(null), TypeError, 'Throws on null');
  assert.throws(() => from(undefined), TypeError, 'Throws on undefined');
  assert.arrayEqual(from('𠮷𠮷𠮷'), ['𠮷', '𠮷', '𠮷'], 'Uses correct string iterator');
  let returnCalls = 0;
  const iterable = createIterable([1, 2, 3], {
    return() {
      returnCalls++;
      return true;
    },
  });
  from(iterable, () => false);
  assert.same(returnCalls, 0, 'does not close the iterator on normal completion');
  const error = new Error();
  assert.throws(() => from(iterable, () => {
    throw error;
  }), it => it === error, 'preserves the mapper error');
  assert.same(returnCalls, 1, 'closes the iterator once when the mapper throws');
  let constructorArguments;
  function C(...args) {
    constructorArguments = args;
  }
  let instance = from.call(C, createIterable([1, 2]));
  assert.true(instance instanceof C, 'generic, iterable case, instanceof');
  assert.arrayEqual(instance, [1, 2], 'generic, iterable case, elements');
  assert.arrayEqual(constructorArguments, [], 'generic, iterable case, constructor arguments');
  const arrayLike = { 0: 1, 1: 2, length: 2 };
  instance = from.call(C, arrayLike);
  assert.true(instance instanceof C, 'generic, array-like case, instanceof');
  assert.arrayEqual(instance, [1, 2], 'generic, array-like case, elements');
  assert.arrayEqual(constructorArguments, [2], 'generic, array-like case, constructor arguments');
  const arrow = fromSource('it => it');
  if (arrow) {
    for (const items of [createIterable([1, 2]), arrayLike]) {
      assert.notThrows(() => {
        const result = from.call(arrow, items);
        assert.true(isArray(result), 'creates an array for a non-constructor receiver');
        assert.deepEqual(result, [1, 2], 'copies the elements for a non-constructor receiver');
      }, items === arrayLike ? 'non-constructor, array-like' : 'non-constructor, iterable');
    }
  }
  assert.arrayEqual(from({ [Symbol.iterator]: null, 0: 1, length: 1 }), [1], 'treats a null iterator method as absent');
  assert.throws(() => from({ [Symbol.iterator]: 42, 0: 1, length: 1 }), TypeError, 'rejects a non-callable iterator method');
  const copy = from({ 0: 1, 2: 3, length: 3 });
  assert.deepEqual(copy, [1, undefined, 3], 'reads a missing array-like index as undefined');
  assert.true(Object.prototype.hasOwnProperty.call(copy, 1), 'creates an own property for the missing index');
  let array = [1, 2, 3];
  let done = false;
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- legacy FF case
  array['@@iterator'] = undefined;
  array[Symbol.iterator] = function () {
    done = true;
    return getIteratorMethod([]).call(this);
  };
  assert.arrayEqual(from(array), [1, 2, 3], 'Array with custom iterator, elements');
  assert.true(done, 'call @@iterator in Array with custom iterator');
  array = [1, 2, 3];
  delete array[1];
  assert.arrayEqual(from(array, String), ['1', 'undefined', '3'], 'Ignores holes');
  array = [1, 2];
  assert.arrayEqual(from.call(Array, array, it => {
    if (it < 4) array.push(it + 2);
    return it;
  }), [1, 2, 3, 4, 5], 'Takes elements added by the callback');
  array = [1, 2, 3, 4];
  assert.arrayEqual(from.call(Array, array, it => {
    array.pop();
    return it;
  }), [1, 2], 'Ignores elements removed by the callback');
  assert.returns(() => from({
    length: -1,
    0: 1,
  }, () => {
    throw new Error();
  }).length, 0, 'Uses ToLength');
  assert.arrayEqual(from([], undefined), [], 'Works with undefined as second argument');
  assert.throws(() => from([], null), TypeError, 'Throws with null as second argument');
  assert.throws(() => from([], 0), TypeError, 'Throws with 0 as second argument');
  assert.throws(() => from([], ''), TypeError, 'Throws with "" as second argument');
  assert.throws(() => from([], false), TypeError, 'Throws with false as second argument');
  assert.throws(() => from([], {}), TypeError, 'Throws with {} as second argument');
  if (DESCRIPTORS) {
    let called = false;
    defineProperty(C.prototype, 0, {
      set() {
        called = true;
      },
    });
    from.call(C, [1, 2, 3]);
    assert.false(called, 'iterable, skips the prototype setter');
    called = false;
    instance = from.call(C, arrayLike);
    assert.false(called, 'array-like, skips the prototype setter');
    assert.arrayEqual(instance, [1, 2], 'array-like, creates the elements despite the prototype setter');

    function ReadOnly() {
      defineProperty(this, 0, { value: 0 });
    }
    let closeCalls = 0;
    const source = createIterable([1], {
      return() {
        closeCalls++;
        return {};
      },
    });
    assert.throws(() => from.call(ReadOnly, source), TypeError, 'throws when createProperty fails');
    assert.same(closeCalls, 1, 'closes the iterator once when createProperty throws');

    let iteratorReads = 0;
    const items = defineProperty({}, Symbol.iterator, {
      get() {
        iteratorReads++;
        return undefined;
      },
    });
    assert.throws(() => from(items, 42), TypeError, 'rejects a non-callable mapper');
    assert.same(iteratorReads, 0, 'checks the mapper before reading the iterator method');
  }
  if (STRICT) {
    let receiver;
    // eslint-disable-next-line no-extend-native -- required for testing
    Number.prototype[Symbol.iterator] = function () {
      receiver = typeof this;
      return createIterator([1, 2]);
    };
    try {
      assert.arrayEqual(from(42), [1, 2], 'Works with iterable primitives');
    } finally {
      delete Number.prototype[Symbol.iterator];
    }
    assert.same(receiver, 'number', 'Does not wrap primitives for @@iterator');
  }
  assert.throws(() => from(null, 42), TypeError, 'throws with null items and a non-callable mapper');
});

QUnit.test('Array.from rejects non-object iterator results', assert => {
  // Safari 14 only fails after successful calls warm up the native method.
  for (let i = 0; i < 1000; i++) from(createIterable([1]));
  const primitives = [undefined, null, false, true, 0, 1, NaN, '', 'foo'];
  if (typeof Symbol.iterator === 'symbol') primitives.push(Symbol());
  if (typeof GLOBAL.BigInt === 'function') primitives.push(GLOBAL.BigInt(0));
  for (const primitive of primitives) {
    for (const mapping of [false, true]) {
      let nextCalls = 0;
      let returnCalls = 0;
      let mapCalls = 0;
      const iterable = createIterable([], {
        next() {
          return ++nextCalls === 1 ? primitive : { done: true };
        },
        return() {
          returnCalls++;
          return {};
        },
      });
      const mapper = mapping ? () => { mapCalls++; } : undefined;
      assert.throws(() => from(iterable, mapper), TypeError, 'rejects a non-object iterator result');
      assert.same(nextCalls, 1, 'does not advance after an invalid result');
      assert.same(returnCalls, 0, 'does not close the iterator');
      assert.same(mapCalls, 0, 'does not call the mapper');
    }
  }
});

QUnit.test('Array.from, abrupt iterator steps', assert => {
  checkIteratorStepErrors(assert, iterable => from(iterable));
});

QUnit.test('Array.from, iterator protocol', assert => {
  checkIteratorNextReadOnce(assert, iterable => from(iterable));
  const error = {};
  assert.throws(() => from(createIterable([1], { return: 1 }), () => {
    throw error;
  }), it => it === error, 'keeps an error of the callback when `return` is not callable');
  if (DESCRIPTORS) {
    const iterator = createIterator([1]);
    let reads = 0;
    defineProperty(iterator, 'return', { get() {
      reads++;
      throw new Error();
    } });
    assert.throws(() => from({ [Symbol.iterator]: () => iterator }, () => {
      throw error;
    }), it => it === error, 'preserves the mapper error when reading `return` throws');
    assert.same(reads, 1, 'reads `return` once');
  }
});
