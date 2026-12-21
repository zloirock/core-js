import { STRICT } from '../helpers/constants.js';

QUnit.test('Array#findLastIndex', assert => {
  const { findLastIndex } = Array.prototype;
  assert.isFunction(findLastIndex);
  assert.arity(findLastIndex, 1);
  assert.name(findLastIndex, 'findLastIndex');
  assert.looksNative(findLastIndex);
  assert.nonEnumerable(Array.prototype, 'findLastIndex');
  const array = [1];
  const context = {};
  array.findLastIndex(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  const calls = [];
  Array(1).findLastIndex((value, index) => calls.push([index, value]));
  assert.deepEqual(calls, [[0, undefined]], 'visits holes as undefined');
  let count = 0;
  assert.same([1, 2, 3].findLastIndex(() => ++count === 1), 2);
  assert.same(count, 1, 'stops after the first match');
  assert.same([{}, 2, NaN, 42, 1].findLastIndex(it => !(it % 2)), 3);
  assert.same([{}, 2, NaN, 42, 1].findLastIndex(it => it > 42), -1);
  let values = '';
  let keys = '';
  [1, 2, 3].findLastIndex((value, key) => {
    values += value;
    keys += key;
  });
  assert.same(values, '321');
  assert.same(keys, '210');
  assert.throws(() => findLastIndex.call([], 0), TypeError);
  if (STRICT) {
    assert.throws(() => findLastIndex.call(null, Boolean), TypeError);
    assert.throws(() => findLastIndex.call(undefined, Boolean), TypeError);
  }
  assert.returns(() => findLastIndex.call({
    length: -1,
    0: 1,
  }, () => {
    throw new Error();
  }), -1, 'uses ToLength');
  assert.true(Array.prototype[Symbol.unscopables].findLastIndex, 'In Array#@@unscopables');
});
