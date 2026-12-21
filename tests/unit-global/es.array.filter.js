import { DESCRIPTORS, PROTO, STRICT } from '../helpers/constants.js';
import { createSpeciesShrinkingArray } from '../helpers/helpers.js';

QUnit.test('Array#filter', assert => {
  const { filter } = Array.prototype;
  assert.isFunction(filter);
  assert.arity(filter, 1);
  assert.name(filter, 'filter');
  assert.looksNative(filter);
  assert.nonEnumerable(Array.prototype, 'filter');
  let array = [1];
  const context = {};
  array.filter(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.deepEqual(Array(1).filter(() => assert.avoid()), [], 'skips holes');
  assert.deepEqual([1, 2, 3, 'q', {}, 4, true, 5].filter(it => typeof it == 'number'), [1, 2, 3, 4, 5]);
  assert.deepEqual([1, 0, 2].filter(Boolean), [1, 2]);
  if (STRICT) {
    assert.throws(() => filter.call(null, () => { /* empty */ }), TypeError);
    assert.throws(() => filter.call(undefined, () => { /* empty */ }), TypeError);
  }
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { length: 3 };
  } };
  assert.deepEqual(array.filter(Boolean), { length: 3 }, '@@species');
  array[0] = 7;
  assert.deepEqual(array.filter(Boolean), { 0: 7, length: 3 }, 'writes from index 0 without changing the species result length');
  if (DESCRIPTORS && PROTO) {
    assert.deepEqual(createSpeciesShrinkingArray().filter(Boolean), [1, 'inherited'], 'visits inherited elements after species lookup');
  }
});
