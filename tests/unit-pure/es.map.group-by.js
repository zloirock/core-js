import { STRICT } from '../helpers/constants.js';
import { createIterable } from '../helpers/helpers.js';

import from from 'core-js-pure/es/array/from';
import Map from 'core-js-pure/es/map';

QUnit.test('Map.groupBy', assert => {
  const { groupBy } = Map;

  assert.isFunction(groupBy);
  assert.arity(groupBy, 2);
  assert.name(groupBy, 'groupBy');

  assert.true(groupBy([], it => it) instanceof Map);

  const invalid = { toString() { assert.avoid('should not stringify invalid arguments'); } };
  assert.throws(() => groupBy([], invalid), TypeError, 'non-callable callback');
  assert.throws(() => groupBy(invalid, it => it), TypeError, 'non-iterable input');

  assert.deepEqual(from(groupBy([], it => it)), []);
  assert.deepEqual(from(groupBy([1, 2], it => it ** 2)), [[1, [1]], [4, [2]]]);
  assert.deepEqual(from(groupBy([1, 2, 1], it => it ** 2)), [[1, [1, 1]], [4, [2]]]);
  assert.deepEqual(from(groupBy(createIterable([1, 2]), it => it ** 2)), [[1, [1]], [4, [2]]]);
  assert.deepEqual(from(groupBy('qwe', it => it)), [['q', ['q']], ['w', ['w']], ['e', ['e']]], 'iterable string');

  const array = [1, 2];
  assert.deepEqual(from(groupBy(array, it => {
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
  assert.deepEqual(from(groupBy([1, 1], (it, i) => i)), [[0, [1]], [1, [1]]], 'callback index increments');
});
