// TODO: Remove from `core-js@4`
import { STRICT } from '../helpers/constants.js';

QUnit.test('Array#filterOut', assert => {
  const { filterOut } = Array.prototype;
  assert.isFunction(filterOut);
  assert.arity(filterOut, 1);
  assert.name(filterOut, 'filterOut');
  assert.looksNative(filterOut);
  assert.nonEnumerable(Array.prototype, 'filterOut');
  let array = [1];
  const context = {};
  array.filterOut(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.deepEqual(Array(1).filterOut(() => assert.avoid()), [], 'skips holes');
  assert.deepEqual([1, 2, 3, 'q', {}, 4, true, 5].filterOut(it => typeof it != 'number'), [1, 2, 3, 4, 5]);
  if (STRICT) {
    assert.throws(() => filterOut.call(null, () => { /* empty */ }), TypeError);
    assert.throws(() => filterOut.call(undefined, () => { /* empty */ }), TypeError);
  }
  assert.notThrows(() => filterOut.call({
    length: -1,
    0: 1,
  }, () => {
    throw new Error();
  }), 'uses ToLength');
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { length: 3 };
  } };
  assert.deepEqual(array.filterOut(Boolean), { length: 3 }, '@@species');
  array[0] = 7;
  assert.deepEqual(array.filterOut(() => false), { 0: 7, length: 3 }, 'writes from index 0 without changing the species result length');
});
