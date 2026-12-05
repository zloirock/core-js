import { checkIteratorNextReadOnce, checkIteratorStepErrors, checkPrimitiveIterable, createIterable } from '../helpers/helpers.js';

QUnit.test('Object.fromEntries', assert => {
  const { fromEntries } = Object;
  assert.isFunction(fromEntries);
  assert.arity(fromEntries, 1);
  assert.name(fromEntries, 'fromEntries');
  assert.looksNative(fromEntries);
  assert.nonEnumerable(Object, 'fromEntries');

  assert.true(fromEntries([]) instanceof Object);
  assert.same(fromEntries([['foo', 1]]).foo, 1);
  assert.same(fromEntries(createIterable([['bar', 2]])).bar, 2);

  class Unit {
    constructor(id) {
      this.id = id;
    }
    toString() {
      return `unit${ this.id }`;
    }
  }
  const units = new Set([new Unit(101), new Unit(102), new Unit(103)]);
  const object = fromEntries(units.entries());
  assert.same(object.unit101.id, 101);
  assert.same(object.unit102.id, 102);
  assert.same(object.unit103.id, 103);
});

// https://issues.chromium.org/issues/585348296
QUnit.test('Object.fromEntries, abrupt iterator steps', assert => {
  checkIteratorStepErrors(assert, iterable => Object.fromEntries(iterable));
});

QUnit.test('Object.fromEntries, iterator protocol', assert => {
  checkPrimitiveIterable(assert, iterable => Object.fromEntries(iterable));
  checkIteratorNextReadOnce(assert, iterable => Object.fromEntries(iterable));
});
