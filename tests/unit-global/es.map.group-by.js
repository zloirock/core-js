import { STRICT } from '../helpers/constants.js';
import { createIterable } from '../helpers/helpers.js';

QUnit.test('Map.groupBy', assert => {
  const { groupBy } = Map;
  const toArray = Array.from;

  assert.isFunction(groupBy);
  assert.arity(groupBy, 2);
  assert.name(groupBy, 'groupBy');
  assert.looksNative(groupBy);
  assert.nonEnumerable(Map, 'groupBy');

  assert.true(Map.groupBy([], it => it) instanceof Map);

  const invalid = { toString() { assert.avoid('should not stringify invalid arguments'); } };
  assert.throws(() => groupBy([], invalid), TypeError, 'non-callable callback');
  assert.throws(() => groupBy(invalid, it => it), TypeError, 'non-iterable input');

  assert.deepEqual(toArray(groupBy([], it => it)), []);
  assert.deepEqual(toArray(groupBy([1, 2], it => it ** 2)), [[1, [1]], [4, [2]]]);
  assert.deepEqual(toArray(groupBy([1, 2, 1], it => it ** 2)), [[1, [1, 1]], [4, [2]]]);
  assert.deepEqual(toArray(groupBy(createIterable([1, 2]), it => it ** 2)), [[1, [1]], [4, [2]]]);
  assert.deepEqual(toArray(groupBy('qwe', it => it)), [['q', ['q']], ['w', ['w']], ['e', ['e']]], 'iterable string');

  const array = [1, 2];
  assert.deepEqual(toArray(groupBy(array, it => {
    if (it < 3) array.push(it + 2);
    return it % 2;
  })), [[1, [1, 3]], [0, [2, 4]]], 'takes elements added by the callback');

  const element = {};
  groupBy([element], function (it, i) {
    assert.same(arguments.length, 2, 'correct number of callback arguments');
    assert.same(it, element, 'correct value in callback');
    assert.same(i, 0, 'correct index in callback');
    if (STRICT) assert.same(this, undefined, 'correct callback context');
  });
  assert.deepEqual(toArray(groupBy([1, 1], (it, i) => i)), [[0, [1]], [1, [1]]], 'callback index increments');
});
