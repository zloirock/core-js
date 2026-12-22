import { PROTO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

import some from 'core-js-pure/es/array/some';

QUnit.test('Array#some', assert => {
  assert.isFunction(some);
  let array = [1];
  const context = {};
  some(array, function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.false(some(Array(1), () => assert.avoid()), 'skips holes');
  let count = 0;
  assert.true(some([1, 2, 3], () => ++count === 1));
  assert.same(count, 1, 'stops after the first true result');
  assert.true(some([1, '2', 3], it => typeof it == 'number'));
  assert.true(some([1, 2, 3], it => it < 3));
  assert.false(some([1, 2, 3], it => it < 0));
  assert.false(some([1, 2, 3], it => typeof it == 'string'));
  assert.false(some([1, 2, 3], function () {
    return +this !== 1;
  }, 1));
  let result = '';
  some([1, 2, 3], (value, key) => {
    result += key;
    return false;
  });
  assert.same(result, '012');
  array = [1, 2, 3];
  assert.false(some(array, (value, key, that) => that !== array));
  function stop(value) { throw value; }
  const negative = { 0: 1, length: -4294967295 };
  assert.same(some(negative, stop), false, 'negative length');
  let stopped = false;
  try {
    some({ 0: 1, length: 1 }, stop);
  } catch (error) {
    stopped = error === 1;
  }
  assert.true(stopped, 'stops when the callback throws');
  if (stopped) {
    const large = { 0: 1, length: 4294967296 };
    assert.throws(() => some(large, stop), error => error === 1, 'length of 2 ** 32');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    const visited = [];
    assert.false(some(shrinking, (value, key) => {
      shrinking.length = 1;
      visited.push(key, value);
      return false;
    }));
    assert.deepEqual(visited, [0, 1, 2, 'inherited'], 'visits inherited elements after the callback shortens the array');
  }
  if (STRICT) {
    assert.throws(() => some(null, () => { /* empty */ }), TypeError);
    assert.throws(() => some(undefined, () => { /* empty */ }), TypeError);
  }
});
