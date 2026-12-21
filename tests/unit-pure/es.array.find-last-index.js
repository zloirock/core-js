import { STRICT } from '../helpers/constants.js';

import findLastIndex from 'core-js-pure/es/array/find-last-index';

QUnit.test('Array#findLastIndex', assert => {
  assert.isFunction(findLastIndex);
  const array = [1];
  const context = {};
  findLastIndex(array, function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  const calls = [];
  findLastIndex(Array(1), (value, index) => calls.push([index, value]));
  assert.deepEqual(calls, [[0, undefined]], 'visits holes as undefined');
  let count = 0;
  assert.same(findLastIndex([1, 2, 3], () => ++count === 1), 2);
  assert.same(count, 1, 'stops after the first match');
  assert.same(findLastIndex([{}, 2, NaN, 42, 1], it => !(it % 2)), 3);
  assert.same(findLastIndex([{}, 2, NaN, 42, 1], it => it === 43), -1);
  let values = '';
  let keys = '';
  findLastIndex([1, 2, 3], (value, key) => {
    values += value;
    keys += key;
  });
  assert.same(values, '321');
  assert.same(keys, '210');
  assert.throws(() => findLastIndex([], 0), TypeError);
  if (STRICT) {
    assert.throws(() => findLastIndex(null, Boolean), TypeError);
    assert.throws(() => findLastIndex(undefined, Boolean), TypeError);
  }
  assert.returns(() => findLastIndex({
    length: -1,
    0: 1,
  }, () => {
    throw new Error();
  }), -1, 'uses ToLength');
});
