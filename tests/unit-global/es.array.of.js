import { DESCRIPTORS } from '../helpers/constants.js';

QUnit.test('Array.of', assert => {
  const { defineProperty } = Object;
  assert.isFunction(Array.of);
  assert.arity(Array.of, 0);
  assert.name(Array.of, 'of');
  assert.looksNative(Array.of);
  assert.nonEnumerable(Array, 'of');
  assert.deepEqual(Array.of.call(Array), []);
  assert.deepEqual(Array.of.call(null, 1), [1]);
  assert.deepEqual(Array.of(1), [1]);
  assert.deepEqual(Array.of(1, 2, 3), [1, 2, 3]);
  let constructorArguments;
  function C(...args) {
    constructorArguments = args;
  }
  const instance = Array.of.call(C, 1, 2);
  assert.true(instance instanceof C);
  assert.arrayEqual(constructorArguments, [2], 'constructor arguments');
  assert.same(instance[0], 1);
  assert.same(instance[1], 2);
  assert.same(instance.length, 2);
  if (DESCRIPTORS) {
    let called = false;
    defineProperty(C.prototype, 0, {
      set() {
        called = true;
      },
    });
    Array.of.call(C, 1, 2, 3);
    assert.false(called, 'Should not call prototype accessors');
  }
});
