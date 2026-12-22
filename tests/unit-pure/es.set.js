/* eslint-disable sonarjs/no-element-overwrite, es/no-typed-arrays -- required for testing */

import { checkIteratorNextReadOnce, checkIteratorStepErrors, checkPrimitiveIterable, createIterable, is, nativeSubclass } from '../helpers/helpers.js';
import { DESCRIPTORS, RHINO } from '../helpers/constants.js';

import getIterator from 'core-js-pure/es/get-iterator';
import getIteratorMethod from 'core-js-pure/es/get-iterator-method';
import from from 'core-js-pure/es/array/from';
import defineProperty from 'core-js-pure/es/object/define-property';
import freeze from 'core-js-pure/es/object/freeze';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import getOwnPropertyNames from 'core-js-pure/es/object/get-own-property-names';
import getOwnPropertySymbols from 'core-js-pure/es/object/get-own-property-symbols';
import keys from 'core-js-pure/es/object/keys';
import ownKeys from 'core-js-pure/es/reflect/own-keys';
import Symbol from 'core-js-pure/es/symbol';
import Map from 'core-js-pure/es/map';
import Set from 'core-js-pure/es/set';

QUnit.test('Set', assert => {
  assert.isFunction(Set);
  assert.nonWritable(Set, 'prototype');
  assert.true('add' in Set.prototype, 'add in Set.prototype');
  assert.true('clear' in Set.prototype, 'clear in Set.prototype');
  assert.true('delete' in Set.prototype, 'delete in Set.prototype');
  assert.true('forEach' in Set.prototype, 'forEach in Set.prototype');
  assert.true('has' in Set.prototype, 'has in Set.prototype');
  assert.true(new Set() instanceof Set, 'new Set instanceof Set');
  let set = new Set();
  set.add(1);
  set.add(2);
  set.add(3);
  set.add(2);
  set.add(1);
  assert.same(set.size, 3);
  const result = [];
  set.forEach(val => {
    result.push(val);
  });
  assert.deepEqual(result, [1, 2, 3]);
  assert.same(new Set(createIterable([1, 2, 3])).size, 3, 'Init from iterable');
  assert.same(new Set(function () {
    // eslint-disable-next-line prefer-rest-params -- required for testing
    return arguments;
  }(1, 2, 3)).size, 3, 'Init from arguments');
  assert.same(new Set([freeze({}), 1]).size, 2, 'Support frozen objects');
  // eslint-disable-next-line unicorn/no-duplicate-set-values -- test deduplication of NaN
  assert.same(new Set([NaN, NaN, NaN]).size, 1);
  assert.deepEqual(from(new Set([3, 4]).add(2).add(1)), [3, 4, 2, 1]);
  let done = false;
  const { add } = Set.prototype;
  const adderError = new Error();
  Set.prototype.add = function () {
    throw adderError;
  };
  assert.throws(() => new Set(createIterable([null, 1, 2], {
    return() {
      return done = true;
    },
  })), error => error === adderError, 'rethrows the adder error, a primitive result of `.return` is ignored');
  Set.prototype.add = add;
  assert.true(done, '.return #throw');
  if (DESCRIPTORS) {
    let reads = 0;
    defineProperty(Set.prototype, 'add', { get() {
      reads++;
      return add;
    } });
    new Set(createIterable([1, 2]));
    defineProperty(Set.prototype, 'add', { value: add, writable: true });
    assert.same(reads, 1, 'reads the adder once');
  }
  const array = [];
  done = false;
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- legacy FF case
  array['@@iterator'] = undefined;
  array[Symbol.iterator] = function () {
    done = true;
    return getIteratorMethod([]).call(this);
  };
  new Set(array);
  assert.true(done);
  const object = {};
  new Set().add(object);
  if (DESCRIPTORS) {
    const results = [];
    for (const key in object) results.push(key);
    assert.arrayEqual(results, []);
    assert.arrayEqual(keys(object), []);
  }
  assert.arrayEqual(getOwnPropertyNames(object), []);
  if (getOwnPropertySymbols) assert.arrayEqual(getOwnPropertySymbols(object), []);
  if (ownKeys) assert.arrayEqual(ownKeys(object), []);
  if (nativeSubclass) {
    const Subclass = nativeSubclass(Set);
    assert.true(new Subclass() instanceof Subclass, 'correct subclassing with native classes #1');
    assert.true(new Subclass() instanceof Set, 'correct subclassing with native classes #2');
    assert.true(new Subclass().add(2).has(2), 'correct subclassing with native classes #3');
  }

  if (typeof ArrayBuffer == 'function') {
    const buffer = new ArrayBuffer(8);
    set = new Set([buffer]);
    assert.true(set.has(buffer), 'works with ArrayBuffer keys');
  }
});

QUnit.test('Set rejects non-object iterator results', assert => {
  for (const primitive of [undefined, null, false, 1, 'foo']) {
    let nextCalls = 0;
    let returnCalls = 0;
    const iterable = createIterable([], {
      next() {
        return ++nextCalls === 1 ? primitive : { done: true };
      },
      return() {
        returnCalls++;
        return {};
      },
    });
    assert.throws(() => new Set(iterable), TypeError, 'rejects a non-object iterator result');
    assert.same(nextCalls, 1, 'does not advance after an invalid result');
    assert.same(returnCalls, 0, 'does not close the iterator');
  }
});

QUnit.test('Set#add', assert => {
  assert.isFunction(Set.prototype.add);
  const array = [];
  let set = new Set();
  set.add(NaN);
  set.add(2);
  set.add(3);
  set.add(2);
  set.add(1);
  set.add(array);
  assert.same(set.size, 5);
  const chain = set.add(NaN);
  assert.same(chain, set);
  assert.same(set.size, 5);
  set.add(2);
  assert.same(set.size, 5);
  set.add(array);
  assert.same(set.size, 5);
  set.add([]);
  assert.same(set.size, 6);
  set.add(4);
  assert.same(set.size, 7);
  const frozen = freeze({});
  set = new Set();
  set.add(frozen);
  assert.true(set.has(frozen));
});

QUnit.test('Set#clear', assert => {
  assert.isFunction(Set.prototype.clear);
  let set = new Set();
  set.clear();
  assert.same(set.size, 0);
  set = new Set();
  set.add(1);
  set.add(2);
  set.add(3);
  set.add(2);
  set.add(1);
  set.clear();
  assert.same(set.size, 0);
  assert.false(set.has(1));
  assert.false(set.has(2));
  assert.false(set.has(3));
  const frozen = freeze({});
  set = new Set();
  set.add(1);
  set.add(frozen);
  set.clear();
  assert.same(set.size, 0, 'Support frozen objects');
  assert.false(set.has(1));
  assert.false(set.has(frozen));
});

QUnit.test('Set#delete', assert => {
  assert.isFunction(Set.prototype.delete);
  const array = [];
  const set = new Set();
  set.add(NaN);
  set.add(2);
  set.add(3);
  set.add(2);
  set.add(1);
  set.add(array);
  assert.same(set.size, 5);
  assert.true(set.delete(NaN));
  assert.same(set.size, 4);
  assert.false(set.delete(4));
  assert.same(set.size, 4);
  set.delete([]);
  assert.same(set.size, 4);
  set.delete(array);
  assert.same(set.size, 3);
  const frozen = freeze({});
  set.add(frozen);
  assert.same(set.size, 4);
  set.delete(frozen);
  assert.same(set.size, 3);
});

QUnit.test('Set#forEach', assert => {
  assert.isFunction(Set.prototype.forEach);
  let result = [];
  let count = 0;
  let set = new Set();
  set.add(1);
  set.add(2);
  set.add(3);
  set.add(2);
  set.add(1);
  set.forEach(value => {
    count++;
    result.push(value);
  });
  assert.same(count, 3);
  assert.deepEqual(result, [1, 2, 3]);
  set = new Set();
  set.add('0');
  set.add('1');
  set.add('2');
  set.add('3');
  result = '';
  set.forEach(it => {
    result += it;
    if (it === '2') {
      set.delete('2');
      set.delete('3');
      set.delete('1');
      set.add('4');
    }
  });
  // Rhino through 1.9.3 misses an entry added after deleting the last one, https://github.com/mozilla/rhino/issues/2705
  if (!RHINO) assert.same(result, '0124');
  set = new Set();
  set.add('0');
  result = '';
  set.forEach(it => {
    set.delete('0');
    if (result !== '') throw new Error();
    result += it;
  });
  assert.same(result, '0');
  set = new Set(['a']);
  const context = {};
  set.forEach(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 'a', 'correct value in callback');
    assert.same(key, 'a', 'correct key in callback');
    assert.same(that, set, 'correct link to set in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.throws(() => {
    Set.prototype.forEach.call(new Map(), () => { /* empty */ });
  }, 'non-generic');
  assert.throws(() => new Set().forEach(1), TypeError, 'non-callable argument with an empty collection');
});

QUnit.test('Set#has', assert => {
  assert.isFunction(Set.prototype.has);
  const array = [];
  const frozen = freeze({});
  const set = new Set();
  set.add(NaN);
  set.add(2);
  set.add(3);
  set.add(2);
  set.add(1);
  set.add(frozen);
  set.add(array);
  assert.true(set.has(NaN));
  assert.true(set.has(array));
  assert.true(set.has(frozen));
  assert.true(set.has(2));
  assert.false(set.has(4));
  assert.false(set.has([]));
});

QUnit.test('Set#size', assert => {
  const set = new Set();
  set.add(1);
  const { size } = set;
  assert.same(typeof size, 'number', 'size is number');
  assert.same(size, 1, 'size is correct');
  if (DESCRIPTORS) {
    const sizeDescriptor = getOwnPropertyDescriptor(Set.prototype, 'size');
    const getter = sizeDescriptor && sizeDescriptor.get;
    const setter = sizeDescriptor && sizeDescriptor.set;
    assert.same(typeof getter, 'function', 'size is getter');
    assert.same(typeof setter, 'undefined', 'size is not setter');
    assert.throws(() => {
      Set.prototype.size;
    }, TypeError);
  }
});

QUnit.test('Set & -0', assert => {
  let set = new Set();
  set.add(-0);
  assert.same(set.size, 1);
  assert.true(set.has(0));
  assert.true(set.has(-0));
  set.forEach(it => {
    assert.false(is(it, -0));
  });
  set.delete(-0);
  assert.same(set.size, 0);
  // Hermes can preserve `-0` when constructing a Set from an array.
  // https://github.com/meta/hermes/issues/2429
  set = new Set([-0]);
  assert.same(set.size, 1);
  set.forEach(key => {
    assert.false(is(key, -0));
  });
  set = new Set();
  set.add(4);
  set.add(3);
  set.add(2);
  set.add(1);
  set.add(0);
  assert.true(set.has(-0));
});

QUnit.test('Set & NaN', assert => {
  // Hermes < 0.13 compares NaN bits
  // eslint-disable-next-line math/no-static-nan-calculations -- testing
  const nan = parseFloat('x');
  const zero = [].length;
  let set = new Set([1, nan, 2, -nan, zero / zero]);
  assert.same(set.size, 3, 'constructor keeps one NaN');
  const values = [];
  set.forEach(value => {
    values.push(value);
  });
  assert.deepEqual(values, [1, NaN, 2], 'NaN keeps the first position');
  set = new Set();
  assert.same(set.add(nan), set, 'add returns the set');
  assert.true(set.has(-nan), 'has with the sign bit');
  assert.same(set.add(-nan), set, 'add with the sign bit returns the set');
  assert.same(set.size, 1, 'add with the sign bit keeps one value');
  assert.true(set.delete(-nan), 'delete with the sign bit');
  assert.same(set.size, 0, 'delete with the sign bit removes the value');
  set.add(-nan);
  assert.true(set.has(nan), 'has without the sign bit');
  assert.true(set.has(zero / zero), 'has with NaN from arithmetic');
  assert.true(set.delete(nan), 'delete without the sign bit');
  assert.same(set.size, 0, 'delete without the sign bit removes the value');
  // V8 ~ Chromium 41- fails only with 5+ values
  set = new Set([1, 2, 3, 4, nan]);
  assert.true(set.has(zero / zero), 'has with NaN from arithmetic, 5 values');
  assert.true(set.delete(zero / zero), 'delete with NaN from arithmetic, 5 values');
  set.add(nan);
  assert.same(set.add(zero / zero).size, 5, 'add with NaN from arithmetic keeps 5 values');
});

QUnit.test('Set#@@toStringTag', assert => {
  assert.same(Set.prototype[Symbol.toStringTag], 'Set', 'Set::@@toStringTag is `Set`');
  assert.same(String(new Set()), '[object Set]', 'correct stringification');
});

QUnit.test('Set Iterator', assert => {
  const set = new Set();
  set.add('a');
  set.add('b');
  set.add('c');
  set.add('d');
  const results = [];
  const iterator = set.keys();
  assert.name(iterator.next, 'next');
  results.push(iterator.next().value);
  assert.true(set.delete('a'));
  assert.true(set.delete('b'));
  assert.true(set.delete('c'));
  set.add('e');
  results.push(iterator.next().value, iterator.next().value);
  assert.true(iterator.next().done);
  set.add('f');
  assert.true(iterator.next().done);
  assert.deepEqual(results, ['a', 'd', 'e']);
});

QUnit.test('Set#keys', assert => {
  assert.isFunction(Set.prototype.keys);
  const set = new Set();
  set.add('q');
  set.add('w');
  set.add('e');
  const iterator = set.keys();
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'Set Iterator');
  assert.deepEqual(iterator.next(), {
    value: 'q',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: 'w',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: 'e',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
});

QUnit.test('Set#values', assert => {
  assert.isFunction(Set.prototype.values);
  assert.false(Object.prototype.hasOwnProperty.call(Set.prototype, 'name'), 'Set prototype has no own name');
  const set = new Set();
  set.add('q');
  set.add('w');
  set.add('e');
  const iterator = set.values();
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'Set Iterator');
  assert.deepEqual(iterator.next(), {
    value: 'q',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: 'w',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: 'e',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
});

QUnit.test('Set#entries', assert => {
  assert.isFunction(Set.prototype.entries);
  const set = new Set();
  set.add('q');
  set.add('w');
  set.add('e');
  const iterator = set.entries();
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'Set Iterator');
  assert.deepEqual(iterator.next(), {
    value: ['q', 'q'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: ['w', 'w'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: ['e', 'e'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
});

QUnit.test('Set#@@iterator', assert => {
  const set = new Set();
  set.add('q');
  set.add('w');
  set.add('e');
  const iterator = getIterator(set);
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'Set Iterator');
  assert.same(String(iterator), '[object Set Iterator]');
  assert.deepEqual(iterator.next(), {
    value: 'q',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: 'w',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: 'e',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
});

QUnit.test('Set constructor, abrupt iterator steps', assert => {
  checkIteratorStepErrors(assert, iterable => new Set(iterable));
});

QUnit.test('Set constructor, iterator protocol', assert => {
  checkPrimitiveIterable(assert, iterable => new Set(iterable));
  checkIteratorNextReadOnce(assert, iterable => new Set(iterable));
});

// Rhino hashes typed array keys by contents, https://github.com/mozilla/rhino/issues/2625
if (typeof Int8Array == 'function') QUnit[RHINO ? 'skip' : 'test']('Set with a typed array value', assert => {
  const value = new Int8Array(2);
  const set = new Set([value]);
  value[0] = 9;
  assert.true(set.has(value), 'the value is found after a write to it');
  set.add(value);
  assert.same(set.size, 1, 'adding the same value does not add an entry');
});

// the native `freeze` leaves no metadata on a value, so polyfilled collections keep such values apart
if (typeof Object.freeze == 'function') QUnit.test('Set with values frozen by the native Object.freeze', assert => {
  const frozen = [Object.freeze({ id: 0 }), Object.freeze({ id: 1 }), Object.freeze({ id: 2 })];
  const set = new Set([frozen[0], frozen[1], 1, frozen[2]]);
  assert.true(set.delete(frozen[0]), 'delete the first value');
  assert.false(set.has(frozen[0]), 'the deleted value is absent');
  assert.true(set.has(frozen[1]), 'the middle value stays');
  assert.true(set.has(frozen[2]), 'the last value stays');
  assert.true(set.delete(frozen[2]), 'delete the value moved in place of the deleted one');
  assert.false(set.has(frozen[2]), 'the moved value is absent after its deletion');
  assert.true(set.has(frozen[1]), 'the remaining value stays');
  assert.true(set.delete(frozen[1]), 'delete the only remaining frozen value');
  assert.false(set.has(frozen[1]), 'no frozen values left');
  set.add(frozen[1]).add(frozen[0]).add(frozen[0]);
  assert.same(set.size, 3, 'adding a frozen value again does not add an entry');
  assert.deepEqual(from(set), [1, frozen[1], frozen[0]], 'values added again go last');
  set.clear();
  assert.false(set.has(frozen[0]), 'clear');
  set.add(frozen[2]);
  assert.true(set.has(frozen[2]), 'a value added after clear');
  assert.same(set.size, 1);
});
