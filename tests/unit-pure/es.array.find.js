import { STRICT } from '../helpers/constants.js';

import find from 'core-js-pure/es/array/find';

QUnit.test('Array#find', assert => {
  assert.isFunction(find);
  const array = [1];
  const context = {};
  find(array, function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  const calls = [];
  find(Array(1), (value, index) => calls.push([index, value]));
  assert.deepEqual(calls, [[0, undefined]], 'visits holes as undefined');
  let count = 0;
  assert.same(find([1, 2, 3], () => ++count === 1), 1);
  assert.same(count, 1, 'stops after the first match');
  assert.same(find([1, 3, NaN, 42, {}], it => it === 42), 42);
  assert.same(find([1, 3, NaN, 42, {}], it => it === 43), undefined);
  assert.throws(() => find([], 0), TypeError);
  if (STRICT) {
    assert.throws(() => find(null, Boolean), TypeError);
    assert.throws(() => find(undefined, Boolean), TypeError);
  }
  assert.returns(() => find({ length: -1, 0: 1 }, () => {
    throw new Error();
  }), undefined, 'uses ToLength');
});
