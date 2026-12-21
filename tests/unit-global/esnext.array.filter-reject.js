import { STRICT } from '../helpers/constants.js';

QUnit.test('Array#filterReject', assert => {
  const { filterReject } = Array.prototype;
  assert.isFunction(filterReject);
  assert.arity(filterReject, 1);
  assert.name(filterReject, 'filterReject');
  assert.looksNative(filterReject);
  assert.nonEnumerable(Array.prototype, 'filterReject');
  let array = [1];
  const context = {};
  array.filterReject(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.deepEqual(Array(1).filterReject(() => assert.avoid()), [], 'skips holes');
  assert.deepEqual([1, 2, 3, 'q', {}, 4, true, 5].filterReject(it => typeof it != 'number'), [1, 2, 3, 4, 5]);
  if (STRICT) {
    assert.throws(() => filterReject.call(null, () => { /* empty */ }), TypeError);
    assert.throws(() => filterReject.call(undefined, () => { /* empty */ }), TypeError);
  }
  assert.notThrows(() => filterReject.call({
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
  assert.deepEqual(array.filterReject(Boolean), { length: 3 }, '@@species');
  array[0] = 7;
  assert.deepEqual(array.filterReject(() => false), { 0: 7, length: 3 }, 'writes from index 0 without changing the species result length');
});
