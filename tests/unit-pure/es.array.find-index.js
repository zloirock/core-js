import { STRICT } from '../helpers/constants.js';

import findIndex from 'core-js-pure/es/array/find-index';

QUnit.test('Array#findIndex', assert => {
  assert.isFunction(findIndex);
  const array = [1];
  const context = {};
  findIndex(array, function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  const calls = [];
  findIndex(Array(1), (value, index) => calls.push([index, value]));
  assert.deepEqual(calls, [[0, undefined]], 'visits holes as undefined');
  let count = 0;
  assert.same(findIndex([1, 2, 3], () => ++count === 1), 0);
  assert.same(count, 1, 'stops after the first match');
  assert.same(findIndex([1, 3, NaN, 42, {}], it => it === 42), 3);
  assert.same(findIndex([1, 3, NaN, 42, {}], it => it === 43), -1);
  assert.throws(() => findIndex([], 0), TypeError);
  if (STRICT) {
    assert.throws(() => findIndex(null, Boolean), TypeError);
    assert.throws(() => findIndex(undefined, Boolean), TypeError);
  }
  assert.returns(() => findIndex({ length: -1, 0: 1 }, () => {
    throw new Error();
  }), -1, 'uses ToLength');
});
