import { STRICT } from '../helpers/constants.js';

import findLast from 'core-js-pure/es/array/find-last';

QUnit.test('Array#findLast', assert => {
  assert.isFunction(findLast);
  const array = [1];
  const context = {};
  findLast(array, function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  const calls = [];
  findLast(Array(1), (value, index) => calls.push([index, value]));
  assert.deepEqual(calls, [[0, undefined]], 'visits holes as undefined');
  let count = 0;
  assert.same(findLast([1, 2, 3], () => ++count === 1), 3);
  assert.same(count, 1, 'stops after the first match');
  assert.same(findLast([{}, 2, NaN, 42, 1], it => !(it % 2)), 42);
  assert.same(findLast([{}, 2, NaN, 42, 1], it => it === 43), undefined);
  let values = '';
  let keys = '';
  findLast([1, 2, 3], (value, key) => {
    values += value;
    keys += key;
  });
  assert.same(values, '321');
  assert.same(keys, '210');
  assert.throws(() => findLast([], 0), TypeError);
  if (STRICT) {
    assert.throws(() => findLast(null, Boolean), TypeError);
    assert.throws(() => findLast(undefined, Boolean), TypeError);
  }
  assert.returns(() => findLast({
    length: -1,
    0: 1,
  }, () => {
    throw new Error();
  }), undefined, 'uses ToLength');
});
