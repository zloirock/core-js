/* eslint-disable sonarjs/no-element-overwrite, es/no-typed-arrays -- required for testing */

import { checkIteratorNextReadOnce, checkIteratorStepErrors, checkPrimitiveIterable, createIterable, is, nativeSubclass } from '../helpers/helpers.js';
import { DESCRIPTORS, RHINO } from '../helpers/constants.js';

import getIterator from 'core-js-pure/es/get-iterator';
import getIteratorMethod from 'core-js-pure/es/get-iterator-method';
import defineProperty from 'core-js-pure/es/object/define-property';
import freeze from 'core-js-pure/es/object/freeze';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import getOwnPropertyNames from 'core-js-pure/es/object/get-own-property-names';
import getOwnPropertySymbols from 'core-js-pure/es/object/get-own-property-symbols';
import keys from 'core-js-pure/es/object/keys';
import ownKeys from 'core-js-pure/es/reflect/own-keys';
import Symbol from 'core-js-pure/es/symbol';
import Set from 'core-js-pure/es/set';
import Map from 'core-js-pure/es/map';

QUnit.test('Map', assert => {
  assert.isFunction(Map);
  assert.nonWritable(Map, 'prototype');
  assert.true('clear' in Map.prototype, 'clear in Map.prototype');
  assert.true('delete' in Map.prototype, 'delete in Map.prototype');
  assert.true('forEach' in Map.prototype, 'forEach in Map.prototype');
  assert.true('get' in Map.prototype, 'get in Map.prototype');
  assert.true('has' in Map.prototype, 'has in Map.prototype');
  assert.true('set' in Map.prototype, 'set in Map.prototype');
  assert.true(new Map() instanceof Map, 'new Map instanceof Map');
  assert.same(new Map(createIterable([[1, 1], [2, 2], [3, 3]])).size, 3, 'Init from iterable');
  assert.same(new Map([[freeze({}), 1], [2, 3]]).size, 2, 'Support frozen objects');
  let done = false;
  assert.throws(() => new Map(createIterable([null, 1, 2], {
    return() {
      done = true;
      return {};
    },
  })), TypeError, 'rethrows the error after closing the iterator');
  assert.true(done, '.return #throw');
  if (DESCRIPTORS) {
    const { set } = Map.prototype;
    let reads = 0;
    defineProperty(Map.prototype, 'set', { get() {
      reads++;
      return set;
    } });
    new Map(createIterable([[1, 1], [2, 2]]));
    defineProperty(Map.prototype, 'set', { value: set, writable: true });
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
  new Map(array);
  assert.true(done);
  const object = {};
  new Map().set(object, 1);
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
    const Subclass = nativeSubclass(Map);
    assert.true(new Subclass() instanceof Subclass, 'correct subclassing with native classes #1');
    assert.true(new Subclass() instanceof Map, 'correct subclassing with native classes #2');
    assert.same(new Subclass().set(1, 2).get(1), 2, 'correct subclassing with native classes #3');
  }

  if (typeof ArrayBuffer == 'function') {
    const buffer = new ArrayBuffer(8);
    const map = new Map([[buffer, 8]]);
    assert.true(map.has(buffer), 'works with ArrayBuffer keys');
  }
});

QUnit.test('Map#clear', assert => {
  assert.isFunction(Map.prototype.clear);
  let map = new Map();
  map.clear();
  assert.same(map.size, 0);
  map = new Map().set(1, 2).set(2, 3).set(1, 4);
  map.clear();
  assert.same(map.size, 0);
  assert.false(map.has(1));
  assert.false(map.has(2));
  const frozen = freeze({});
  map = new Map().set(1, 2).set(frozen, 3);
  map.clear();
  assert.same(map.size, 0, 'Support frozen objects');
  assert.false(map.has(1));
  assert.false(map.has(frozen));
});

QUnit.test('Map#delete', assert => {
  assert.isFunction(Map.prototype.delete);
  const object = {};
  const map = new Map();
  map.set(NaN, 1);
  map.set(2, 1);
  map.set(3, 7);
  map.set(2, 5);
  map.set(1, 4);
  map.set(object, 9);
  assert.same(map.size, 5);
  assert.true(map.delete(NaN));
  assert.same(map.size, 4);
  assert.false(map.delete(4));
  assert.same(map.size, 4);
  map.delete([]);
  assert.same(map.size, 4);
  map.delete(object);
  assert.same(map.size, 3);
  const frozen = freeze({});
  map.set(frozen, 42);
  assert.same(map.size, 4);
  map.delete(frozen);
  assert.same(map.size, 3);
});

QUnit.test('Map#forEach', assert => {
  assert.isFunction(Map.prototype.forEach);
  let result = {};
  let count = 0;
  const object = {};
  let map = new Map();
  map.set(NaN, 1);
  map.set(2, 1);
  map.set(3, 7);
  map.set(2, 5);
  map.set(1, 4);
  map.set(object, 9);
  map.forEach((value, key) => {
    count++;
    result[value] = key;
  });
  assert.same(count, 5);
  assert.deepEqual(result, {
    1: NaN,
    7: 3,
    5: 2,
    4: 1,
    9: object,
  });
  map = new Map();
  map.set('0', 9);
  map.set('1', 9);
  map.set('2', 9);
  map.set('3', 9);
  result = '';
  map.forEach((value, key) => {
    result += key;
    if (key === '2') {
      map.delete('2');
      map.delete('3');
      map.delete('1');
      map.set('4', 9);
    }
  });
  // Rhino through 1.9.3 misses an entry added after deleting the last one, https://github.com/mozilla/rhino/issues/2705
  if (!RHINO) assert.same(result, '0124');
  map = new Map([['0', 1]]);
  result = '';
  map.forEach(it => {
    map.delete('0');
    if (result !== '') throw new Error();
    result += it;
  });
  assert.same(result, '1');
  map = new Map([['a', 1]]);
  const context = {};
  map.forEach(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 'a', 'correct key in callback');
    assert.same(that, map, 'correct link to map in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.throws(() => Map.prototype.forEach.call(new Set(), () => { /* empty */ }), 'non-generic');
  assert.throws(() => new Map().forEach(1), TypeError, 'non-callable argument with an empty collection');
});

QUnit.test('Map#get', assert => {
  assert.isFunction(Map.prototype.get);
  const object = {};
  const frozen = freeze({});
  const map = new Map();
  map.set(NaN, 1);
  map.set(2, 1);
  map.set(3, 1);
  map.set(2, 5);
  map.set(1, 4);
  map.set(frozen, 42);
  map.set(object, object);
  assert.same(map.get(NaN), 1);
  assert.same(map.get(4), undefined);
  assert.same(map.get({}), undefined);
  assert.same(map.get(object), object);
  assert.same(map.get(frozen), 42);
  assert.same(map.get(2), 5);
});

QUnit.test('Map#has', assert => {
  assert.isFunction(Map.prototype.has);
  const object = {};
  const frozen = freeze({});
  const map = new Map();
  map.set(NaN, 1);
  map.set(2, 1);
  map.set(3, 1);
  map.set(2, 5);
  map.set(1, 4);
  map.set(frozen, 42);
  map.set(object, object);
  assert.true(map.has(NaN));
  assert.true(map.has(object));
  assert.true(map.has(2));
  assert.true(map.has(frozen));
  assert.false(map.has(4));
  assert.false(map.has({}));
});

QUnit.test('Map#set', assert => {
  assert.isFunction(Map.prototype.set);
  const object = {};
  let map = new Map();
  map.set(NaN, 1);
  map.set(2, 1);
  map.set(3, 1);
  map.set(2, 5);
  map.set(1, 4);
  map.set(object, object);
  assert.same(map.size, 5);
  const chain = map.set(7, 2);
  assert.same(chain, map);
  map.set(7, 2);
  assert.same(map.size, 6);
  assert.same(map.get(7), 2);
  assert.same(map.get(NaN), 1);
  map.set(NaN, 42);
  assert.same(map.size, 6);
  assert.same(map.get(NaN), 42);
  map.set({}, 11);
  assert.same(map.size, 7);
  assert.same(map.get(object), object);
  map.set(object, 27);
  assert.same(map.size, 7);
  assert.same(map.get(object), 27);
  map = new Map();
  map.set(NaN, 2);
  map.set(NaN, 3);
  map.set(NaN, 4);
  assert.same(map.size, 1);
  const frozen = freeze({});
  map = new Map().set(frozen, 42);
  assert.same(map.get(frozen), 42);
});

QUnit.test('Map#size', assert => {
  const map = new Map();
  map.set(2, 1);
  const { size } = map;
  assert.same(typeof size, 'number', 'size is number');
  assert.same(size, 1, 'size is correct');
  if (DESCRIPTORS) {
    const sizeDescriptor = getOwnPropertyDescriptor(Map.prototype, 'size');
    const getter = sizeDescriptor && sizeDescriptor.get;
    const setter = sizeDescriptor && sizeDescriptor.set;
    assert.same(typeof getter, 'function', 'size is getter');
    assert.same(typeof setter, 'undefined', 'size is not setter');
    assert.throws(() => Map.prototype.size, TypeError);
  }
});

QUnit.test('Map & -0', assert => {
  let map = new Map();
  map.set(-0, 1);
  assert.same(map.size, 1);
  assert.true(map.has(0));
  assert.true(map.has(-0));
  assert.same(map.get(0), 1);
  assert.same(map.get(-0), 1);
  map.forEach((val, key) => {
    assert.false(is(key, -0));
  });
  map.delete(-0);
  assert.same(map.size, 0);
  map = new Map([[-0, 1]]);
  map.forEach((val, key) => {
    assert.false(is(key, -0));
  });
  map = new Map();
  map.set(4, 4);
  map.set(3, 3);
  map.set(2, 2);
  map.set(1, 1);
  map.set(0, 0);
  assert.true(map.has(-0));
});

QUnit.test('Map & NaN', assert => {
  // Hermes < 0.13 compares NaN bits
  // eslint-disable-next-line math/no-static-nan-calculations -- testing
  const nan = parseFloat('x');
  const zero = [].length;
  let map = new Map([[1, 'a'], [nan, 'b'], [2, 'c'], [-nan, 'd'], [zero / zero, 'e']]);
  assert.same(map.size, 3, 'constructor keeps one NaN key');
  const seenKeys = [];
  const seenValues = [];
  map.forEach((value, key) => {
    seenKeys.push(key);
    seenValues.push(value);
  });
  assert.deepEqual(seenKeys, [1, NaN, 2], 'NaN key keeps the first position');
  assert.deepEqual(seenValues, ['a', 'e', 'c'], 'the last NaN entry sets the value');
  map = new Map();
  assert.same(map.set(nan, 'a'), map, 'set returns the map');
  assert.true(map.has(-nan), 'has with the sign bit');
  assert.same(map.get(-nan), 'a', 'get with the sign bit');
  assert.same(map.set(-nan, 'b'), map, 'set with the sign bit returns the map');
  assert.same(map.size, 1, 'set with the sign bit keeps one entry');
  assert.same(map.get(nan), 'b', 'set with the sign bit overwrites the value');
  assert.true(map.delete(-nan), 'delete with the sign bit');
  assert.same(map.size, 0, 'delete with the sign bit removes the entry');
  map.set(-nan, 1);
  assert.true(map.has(nan), 'has without the sign bit');
  assert.same(map.get(zero / zero), 1, 'get with NaN from arithmetic');
  assert.true(map.delete(nan), 'delete without the sign bit');
  assert.same(map.size, 0, 'delete without the sign bit removes the entry');
  // V8 ~ Chromium 41- fails only with 5+ entries
  map = new Map([[1, 'a'], [2, 'b'], [3, 'c'], [4, 'd'], [nan, 'e']]);
  assert.true(map.has(zero / zero), 'has with NaN from arithmetic, 5 entries');
  assert.same(map.get(zero / zero), 'e', 'get with NaN from arithmetic, 5 entries');
  assert.true(map.delete(zero / zero), 'delete with NaN from arithmetic, 5 entries');
  map.set(nan, 'f');
  assert.same(map.set(zero / zero, 'g').size, 5, 'set with NaN from arithmetic keeps 5 entries');
});

QUnit.test('Map#@@toStringTag', assert => {
  assert.same(Map.prototype[Symbol.toStringTag], 'Map', 'Map::@@toStringTag is `Map`');
  assert.same(String(new Map()), '[object Map]', 'correct stringification');
});

QUnit.test('Map Iterator', assert => {
  const map = new Map();
  map.set('a', 1);
  map.set('b', 2);
  map.set('c', 3);
  map.set('d', 4);
  const results = [];
  const iterator = map.keys();
  assert.name(iterator.next, 'next');
  results.push(iterator.next().value);
  assert.true(map.delete('a'));
  assert.true(map.delete('b'));
  assert.true(map.delete('c'));
  map.set('e');
  results.push(iterator.next().value, iterator.next().value);
  assert.true(iterator.next().done);
  map.set('f');
  assert.true(iterator.next().done);
  assert.deepEqual(results, ['a', 'd', 'e']);
});

QUnit.test('Map#keys', assert => {
  assert.isFunction(Map.prototype.keys);
  const map = new Map();
  map.set('a', 'q');
  map.set('s', 'w');
  map.set('d', 'e');
  const iterator = map.keys();
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'Map Iterator');
  assert.deepEqual(iterator.next(), {
    value: 'a',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: 's',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: 'd',
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
});

QUnit.test('Map#values', assert => {
  assert.isFunction(Map.prototype.values);
  const map = new Map();
  map.set('a', 'q');
  map.set('s', 'w');
  map.set('d', 'e');
  const iterator = map.values();
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'Map Iterator');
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

QUnit.test('Map#entries', assert => {
  assert.isFunction(Map.prototype.entries);
  const map = new Map();
  map.set('a', 'q');
  map.set('s', 'w');
  map.set('d', 'e');
  const iterator = map.entries();
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'Map Iterator');
  assert.deepEqual(iterator.next(), {
    value: ['a', 'q'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: ['s', 'w'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: ['d', 'e'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
});

QUnit.test('Map#@@iterator', assert => {
  const map = new Map();
  map.set('a', 'q');
  map.set('s', 'w');
  map.set('d', 'e');
  const iterator = getIterator(map);
  assert.isIterator(iterator);
  assert.isIterable(iterator);
  assert.same(iterator[Symbol.toStringTag], 'Map Iterator');
  assert.same(String(iterator), '[object Map Iterator]');
  assert.deepEqual(iterator.next(), {
    value: ['a', 'q'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: ['s', 'w'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: ['d', 'e'],
    done: false,
  });
  assert.deepEqual(iterator.next(), {
    value: undefined,
    done: true,
  });
});

QUnit.test('Map constructor, abrupt iterator steps', assert => {
  checkIteratorStepErrors(assert, iterable => new Map(iterable));
});

QUnit.test('Map constructor, iterator protocol', assert => {
  checkPrimitiveIterable(assert, iterable => new Map(iterable));
  checkIteratorNextReadOnce(assert, iterable => new Map(iterable));
});

// Rhino hashes typed array keys by contents, https://github.com/mozilla/rhino/issues/2625
if (typeof Int8Array == 'function') QUnit[RHINO ? 'skip' : 'test']('Map with a typed array key', assert => {
  const key = new Int8Array(2);
  const map = new Map([[key, 1]]);
  key[0] = 9;
  assert.same(map.get(key), 1, 'the key is found after a write to it');
  map.set(key, 2);
  assert.same(map.size, 1, 'setting the same key does not add an entry');
});

// the native `freeze` leaves no metadata on a key, so polyfilled collections keep such keys apart
if (typeof Object.freeze == 'function') QUnit.test('Map with keys frozen by the native Object.freeze', assert => {
  const frozen = [Object.freeze({ id: 0 }), Object.freeze({ id: 1 }), Object.freeze({ id: 2 })];
  const map = new Map([[frozen[1], 1], [frozen[0], 0], [1, 'one'], [frozen[2], 2]]);
  assert.true(map.delete(frozen[0]), 'delete a key in the middle');
  assert.false(map.has(frozen[0]), 'the deleted key is absent');
  assert.same(map.get(frozen[1]), 1, 'the first key stays');
  assert.same(map.get(frozen[2]), 2, 'the last key stays');
  assert.true(map.delete(frozen[2]), 'delete the key moved in place of the deleted one');
  assert.false(map.has(frozen[2]), 'the moved key is absent after its deletion');
  assert.same(map.get(frozen[1]), 1, 'the remaining key stays');
  assert.true(map.delete(frozen[1]), 'delete the only remaining frozen key');
  assert.false(map.has(frozen[1]), 'no frozen keys left');
  assert.same(map.get(1), 'one', 'a primitive key stays');
  map.set(frozen[1], 'again').set(frozen[0], 0).set(frozen[0], 'zero');
  assert.same(map.get(frozen[0]), 'zero', 'setting a frozen key again replaces its value');
  assert.same(map.size, 3, 'setting a frozen key again does not add an entry');
  const order = [];
  map.forEach((value, key) => order.push(key));
  assert.deepEqual(order, [1, frozen[1], frozen[0]], 'keys added again go last');
  map.clear();
  assert.false(map.has(frozen[0]), 'clear');
  map.set(frozen[2], 2);
  assert.same(map.get(frozen[2]), 2, 'a key added after clear');
  assert.same(map.size, 1);
});
