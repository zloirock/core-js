import { STRICT } from '../helpers/constants.js';

QUnit.test('Array#findLast', assert => {
  const { findLast } = Array.prototype;
  assert.isFunction(findLast);
  assert.arity(findLast, 1);
  assert.name(findLast, 'findLast');
  assert.looksNative(findLast);
  assert.nonEnumerable(Array.prototype, 'findLast');
  const array = [1];
  const context = {};
  array.findLast(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  const calls = [];
  Array(1).findLast((value, index) => calls.push([index, value]));
  assert.deepEqual(calls, [[0, undefined]], 'visits holes as undefined');
  let count = 0;
  assert.same([1, 2, 3].findLast(() => ++count === 1), 3);
  assert.same(count, 1, 'stops after the first match');
  assert.same([{}, 2, NaN, 42, 1].findLast(it => !(it % 2)), 42);
  assert.same([{}, 2, NaN, 42, 1].findLast(it => it === 43), undefined);
  let values = '';
  let keys = '';
  [1, 2, 3].findLast((value, key) => {
    values += value;
    keys += key;
  });
  assert.same(values, '321');
  assert.same(keys, '210');
  assert.throws(() => findLast.call([], 0), TypeError);
  if (STRICT) {
    assert.throws(() => findLast.call(null, Boolean), TypeError);
    assert.throws(() => findLast.call(undefined, Boolean), TypeError);
  }
  assert.returns(() => findLast.call({
    length: -1,
    0: 1,
  }, () => {
    throw new Error();
  }), undefined, 'uses ToLength');
  assert.true(Array.prototype[Symbol.unscopables].findLast, 'In Array#@@unscopables');
});
