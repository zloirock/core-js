import { STRICT } from '../helpers/constants.js';

QUnit.test('Array#find', assert => {
  const { find } = Array.prototype;
  assert.isFunction(find);
  assert.arity(find, 1);
  assert.name(find, 'find');
  assert.looksNative(find);
  assert.nonEnumerable(Array.prototype, 'find');
  const array = [1];
  const context = {};
  array.find(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  const calls = [];
  Array(1).find((value, index) => calls.push([index, value]));
  assert.deepEqual(calls, [[0, undefined]], 'visits holes as undefined');
  let count = 0;
  assert.same([1, 2, 3].find(() => ++count === 1), 1);
  assert.same(count, 1, 'stops after the first match');
  assert.same([1, 3, NaN, 42, {}].find(it => it === 42), 42);
  assert.same([1, 3, NaN, 42, {}].find(it => it === 43), undefined);
  assert.throws(() => find.call([], 0), TypeError);
  if (STRICT) {
    assert.throws(() => find.call(null, Boolean), TypeError);
    assert.throws(() => find.call(undefined, Boolean), TypeError);
  }
  assert.returns(() => find.call({
    length: -1,
    0: 1,
  }, () => {
    throw new Error();
  }), undefined, 'uses ToLength');
  assert.true(Array.prototype[Symbol.unscopables].find, 'In Array#@@unscopables');
});
