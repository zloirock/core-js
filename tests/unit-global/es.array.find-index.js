import { STRICT } from '../helpers/constants.js';

QUnit.test('Array#findIndex', assert => {
  const { findIndex } = Array.prototype;
  assert.isFunction(findIndex);
  assert.arity(findIndex, 1);
  assert.name(findIndex, 'findIndex');
  assert.looksNative(findIndex);
  assert.nonEnumerable(Array.prototype, 'findIndex');
  const array = [1];
  const context = {};
  array.findIndex(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  const calls = [];
  Array(1).findIndex((value, index) => calls.push([index, value]));
  assert.deepEqual(calls, [[0, undefined]], 'visits holes as undefined');
  let count = 0;
  assert.same([1, 2, 3].findIndex(() => ++count === 1), 0);
  assert.same(count, 1, 'stops after the first match');
  // eslint-disable-next-line unicorn/prefer-array-index-of -- ignore
  assert.same([1, 3, NaN, 42, {}].findIndex(it => it === 42), 3);
  // eslint-disable-next-line unicorn/prefer-array-index-of -- ignore
  assert.same([1, 3, NaN, 42, {}].findIndex(it => it === 43), -1);
  assert.throws(() => findIndex.call([], 0), TypeError);
  if (STRICT) {
    assert.throws(() => findIndex.call(null, Boolean), TypeError);
    assert.throws(() => findIndex.call(undefined, Boolean), TypeError);
  }
  assert.returns(() => findIndex.call({
    length: -1,
    0: 1,
  }, () => {
    throw new Error();
  }), -1, 'uses ToLength');
  assert.true(Array.prototype[Symbol.unscopables].findIndex, 'In Array#@@unscopables');
});
