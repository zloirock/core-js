/* eslint-disable es/no-typed-arrays -- required for testing */

import { checkIteratorNextReadOnce, checkIteratorStepErrors, checkPrimitiveIterable, createIterable, nativeSubclass } from '../helpers/helpers.js';
import { DESCRIPTORS, FREEZES_FUNCTION_PROTOTYPE, FREEZING, RHINO, WEAK_SYMBOL_KEYS } from '../helpers/constants.js';

import getIteratorMethod from 'core-js-pure/es/get-iterator-method';
import defineProperty from 'core-js-pure/es/object/define-property';
import freeze from 'core-js-pure/es/object/freeze';
import isFrozen from 'core-js-pure/es/object/is-frozen';
import isSealed from 'core-js-pure/es/object/is-sealed';
import getOwnPropertyNames from 'core-js-pure/es/object/get-own-property-names';
import getOwnPropertySymbols from 'core-js-pure/es/object/get-own-property-symbols';
import keys from 'core-js-pure/es/object/keys';
import seal from 'core-js-pure/es/object/seal';
import ownKeys from 'core-js-pure/es/reflect/own-keys';
import Symbol from 'core-js-pure/es/symbol';
import WeakMap from 'core-js-pure/es/weak-map';

QUnit.test('WeakMap', assert => {
  assert.isFunction(WeakMap);
  assert.nonWritable(WeakMap, 'prototype');
  assert.true('delete' in WeakMap.prototype, 'delete in WeakMap.prototype');
  assert.true('get' in WeakMap.prototype, 'get in WeakMap.prototype');
  assert.true('has' in WeakMap.prototype, 'has in WeakMap.prototype');
  assert.true('set' in WeakMap.prototype, 'set in WeakMap.prototype');
  assert.true(new WeakMap() instanceof WeakMap, 'new WeakMap instanceof WeakMap');
  let object = {};
  assert.same(new WeakMap(createIterable([[object, 42]])).get(object), 42, 'Init from iterable');
  let weakmap = new WeakMap();
  const frozen = freeze({});
  weakmap.set(frozen, 42);
  assert.same(weakmap.get(frozen), 42, 'Support frozen objects');
  weakmap = new WeakMap();
  weakmap.set(frozen, 42);
  assert.true(weakmap.has(frozen), 'works with frozen objects, #1');
  assert.same(weakmap.get(frozen), 42, 'works with frozen objects, #2');
  weakmap.delete(frozen);
  assert.false(weakmap.has(frozen), 'works with frozen objects, #3');
  assert.same(weakmap.get(frozen), undefined, 'works with frozen objects, #4');
  let done = false;
  assert.throws(() => new WeakMap(createIterable([null, 1, 2], {
    return() {
      done = true;
      return {};
    },
  })), TypeError, 'rethrows the error after closing the iterator');
  assert.true(done, '.return #throw');
  assert.false('clear' in WeakMap.prototype, 'should not contains `.clear` method');
  if (DESCRIPTORS) {
    const { set } = WeakMap.prototype;
    let reads = 0;
    defineProperty(WeakMap.prototype, 'set', { get() {
      reads++;
      return set;
    } });
    new WeakMap(createIterable([[{}, 1], [{}, 2]]));
    defineProperty(WeakMap.prototype, 'set', { value: set, writable: true });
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
  new WeakMap(array);
  assert.true(done);
  object = {};
  new WeakMap().set(object, 1);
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
    const Subclass = nativeSubclass(WeakMap);
    assert.true(new Subclass() instanceof Subclass, 'correct subclassing with native classes #1');
    assert.true(new Subclass() instanceof WeakMap, 'correct subclassing with native classes #2');
    object = {};
    assert.same(new Subclass().set(object, 2).get(object), 2, 'correct subclassing with native classes #3');
  }

  if (typeof ArrayBuffer == 'function') {
    const buffer = new ArrayBuffer(8);
    const map = new WeakMap([[buffer, 8]]);
    assert.true(map.has(buffer), 'works with ArrayBuffer keys');
  }
});

QUnit.test('WeakMap#delete', assert => {
  assert.isFunction(WeakMap.prototype.delete);
  const a = {};
  const b = {};
  const weakmap = new WeakMap();
  weakmap.set(a, 42);
  weakmap.set(b, 21);
  assert.true(weakmap.has(a), 'WeakMap has values before .delete() #1');
  assert.true(weakmap.has(b), 'WeakMap has values before .delete() #2');
  weakmap.delete(a);
  assert.false(weakmap.has(a), 'WeakMap has not value after .delete() #1');
  assert.true(weakmap.has(b), 'WeakMap still has value after .delete() #2');
  assert.returns(() => weakmap.delete(1), false, 'return false on primitive');
  assert.throws(() => WeakMap.prototype.delete.call({}, 1), TypeError, 'checks the receiver before a primitive key');
  const object = {};
  weakmap.set(object, 42);
  freeze(object);
  assert.true(weakmap.has(object), 'works with frozen objects #1');
  weakmap.delete(object);
  assert.false(weakmap.has(object), 'works with frozen objects #2');
});

QUnit.test('WeakMap#get', assert => {
  assert.isFunction(WeakMap.prototype.get);
  const weakmap = new WeakMap();
  assert.same(weakmap.get({}), undefined, 'WeakMap .get() before .set() return undefined');
  // Firefox 37- returns the second argument for a missing key
  assert.same(weakmap.get({}, 42), undefined, 'WeakMap .get() ignores the second argument');
  let object = {};
  weakmap.set(object, 42);
  assert.same(weakmap.get(object), 42, 'WeakMap .get() return value');
  weakmap.delete(object);
  assert.same(weakmap.get(object), undefined, 'WeakMap .get() after .delete() return undefined');
  assert.returns(() => weakmap.get(1), undefined, 'return undefined on primitive');
  assert.throws(() => WeakMap.prototype.get.call({}, 1), TypeError, 'checks the receiver before a primitive key');
  object = {};
  weakmap.set(object, 42);
  freeze(object);
  assert.same(weakmap.get(object), 42, 'works with frozen objects #1');
  weakmap.delete(object);
  assert.same(weakmap.get(object), undefined, 'works with frozen objects #2');
});

QUnit.test('WeakMap#has', assert => {
  assert.isFunction(WeakMap.prototype.has);
  const weakmap = new WeakMap();
  assert.false(weakmap.has({}), 'WeakMap .has() before .set() return false');
  let object = {};
  weakmap.set(object, 42);
  assert.true(weakmap.has(object), 'WeakMap .has() return true');
  weakmap.delete(object);
  assert.false(weakmap.has(object), 'WeakMap .has() after .delete() return false');
  assert.returns(() => weakmap.has(1), false, 'return false on primitive');
  assert.throws(() => WeakMap.prototype.has.call({}, 1), TypeError, 'checks the receiver before a primitive key');
  object = {};
  weakmap.set(object, 42);
  freeze(object);
  assert.true(weakmap.has(object), 'works with frozen objects #1');
  weakmap.delete(object);
  assert.false(weakmap.has(object), 'works with frozen objects #2');
});

QUnit.test('WeakMap#set', assert => {
  assert.isFunction(WeakMap.prototype.set);
  const weakmap = new WeakMap();
  const object = {};
  weakmap.set(object, 33);
  assert.same(weakmap.get(object), 33, 'works with object as keys');
  assert.same(weakmap.set({}, 42), weakmap, 'chaining');
  assert.throws(() => new WeakMap().set(42, 42), 'throws with primitive keys');
  const object1 = freeze({});
  const object2 = {};
  weakmap.set(object1, 42);
  weakmap.set(object2, 42);
  freeze(object2);
  assert.same(weakmap.get(object1), 42, 'works with frozen objects #1');
  assert.same(weakmap.get(object2), 42, 'works with frozen objects #2');
  weakmap.set(object2, 43);
  assert.same(weakmap.get(object2), 43, 'updates a key frozen after insertion');
  weakmap.delete(object1);
  weakmap.delete(object2);
  assert.same(weakmap.get(object1), undefined, 'works with frozen objects #3');
  assert.same(weakmap.get(object2), undefined, 'works with frozen objects #4');
  const array = freeze([]);
  weakmap.set(array, 42);
  assert.same(weakmap.get(array), 42, 'works with frozen arrays #1');
  if (FREEZING) assert.true(isFrozen(array), 'works with frozen arrays #2');
  // ChakraCore loses the integrity level of such keys in `set`
  const afterDelete = { a: 1, b: 2 };
  delete afterDelete.a;
  const frozenKeys = [function () { /* empty */ }, { 0: 1 }, afterDelete, new Error('e')];
  for (const key of frozenKeys) weakmap.set(freeze(key), 42);
  const sealed = { a: 1, b: 2 };
  delete sealed.a;
  seal(sealed);
  weakmap.set(sealed, 42);
  // an arrow function has no `prototype` and is frozen by `seal`
  function sealedFunction() { /* empty */ }
  seal(sealedFunction);
  weakmap.set(sealedFunction, 42);
  for (const key of frozenKeys) assert.same(weakmap.get(key), 42, 'works with frozen non-array keys #1');
  assert.same(weakmap.get(sealed), 42, 'works with sealed keys #1');
  assert.same(weakmap.get(sealedFunction), 42, 'works with sealed functions #1');
  if (FREEZING) {
    for (const key of frozenKeys) assert.true(isFrozen(key), 'works with frozen non-array keys #2');
    assert.true(isSealed(sealed), 'works with sealed keys #2');
    assert.false(isFrozen(sealed), 'works with sealed keys #3');
    assert.true(isSealed(sealedFunction), 'works with sealed functions #2');
    if (FREEZES_FUNCTION_PROTOTYPE) assert.false(isFrozen(sealedFunction), 'works with sealed functions #3');
  }
});

QUnit.test('WeakMap with frozen keys on a frozen instance', assert => {
  const key = freeze({});
  const weakmap = freeze(new WeakMap());
  const other = freeze(new WeakMap());
  assert.false(weakmap.has(key), 'has before set');
  assert.same(weakmap.set(key, 42), weakmap, 'set');
  assert.same(weakmap.get(key), 42, 'get');
  assert.true(weakmap.has(key), 'has');
  assert.false(other.has(key), 'another instance does not see the key');
  weakmap.set(key, 43);
  assert.same(weakmap.get(key), 43, 'set again');
  assert.true(weakmap.delete(key), 'delete');
  assert.false(weakmap.has(key), 'has after delete');
});

// the native `freeze` leaves no metadata on the keys
if (typeof Object.freeze == 'function') QUnit.test('WeakMap with frozen keys on an instance frozen by the native Object.freeze', assert => {
  const key = Object.freeze({});
  const weakmap = Object.freeze(new WeakMap());
  const other = Object.freeze(new WeakMap());
  assert.same(weakmap.set(key, 42), weakmap, 'set');
  assert.same(weakmap.get(key), 42, 'get');
  assert.false(other.has(key), 'another instance does not see the key');
  assert.true(weakmap.delete(key), 'delete');
  assert.false(weakmap.has(key), 'has after delete');
});

QUnit.test('WeakMap#@@toStringTag', assert => {
  assert.same(WeakMap.prototype[Symbol.toStringTag], 'WeakMap', 'WeakMap::@@toStringTag is `WeakMap`');
  assert.same(String(new WeakMap()), '[object WeakMap]', 'correct stringification');
});

QUnit.test('WeakMap constructor, abrupt iterator steps', assert => {
  checkIteratorStepErrors(assert, iterable => new WeakMap(iterable));
});

QUnit.test('WeakMap constructor, iterator protocol', assert => {
  checkPrimitiveIterable(assert, iterable => new WeakMap(iterable));
  checkIteratorNextReadOnce(assert, iterable => new WeakMap(iterable));
});

if (WEAK_SYMBOL_KEYS) QUnit.test('WeakMap with a symbol key', assert => {
  const symbol = Symbol('key');
  const weakmap = new WeakMap([[symbol, 1]]);
  assert.same(weakmap.get(symbol), 1, '.get() returns the value');
  assert.true(weakmap.has(symbol), '.has() finds the key');
  assert.true(weakmap.delete(symbol), '.delete() removes the key');
  assert.false(weakmap.has(symbol), 'no key after .delete()');
});

// Rhino compares typed array keys by contents, https://github.com/mozilla/rhino/issues/2625
if (typeof Int8Array == 'function') QUnit[RHINO ? 'skip' : 'test']('WeakMap with a typed array key', assert => {
  const map = new WeakMap([[new Int8Array(2), 1]]);
  assert.false(map.has(new Int8Array(2)), 'an array with equal contents is another key');
  assert.same(map.get(new Int8Array(2)), undefined, 'no value for an array with equal contents');
});
