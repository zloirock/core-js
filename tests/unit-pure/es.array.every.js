import { PROTO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

import every from 'core-js-pure/es/array/every';

QUnit.test('Array#every', assert => {
  assert.isFunction(every);
  const array = [1];
  const context = {};
  every(array, function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.true(every(Array(1), () => assert.avoid()), 'skips holes');
  let count = 0;
  assert.false(every([1, 2, 3], () => ++count !== 1));
  assert.same(count, 1, 'stops after the first false result');
  assert.true(every([1, 2, 3], it => typeof it == 'number'));
  assert.true(every([1, 2, 3], it => it < 4));
  assert.false(every([1, 2, 3], it => it < 3));
  assert.false(every([1, 2, 3], it => typeof it == 'string'));
  assert.true(every([1, 2, 3], function () {
    return +this === 1;
  }, 1));
  let rez = '';
  every([1, 2, 3], (value, key) => rez += key);
  assert.same(rez, '012');
  const arr = [1, 2, 3];
  assert.true(every(arr, (value, key, that) => that === arr));
  function stop(value) { throw value; }
  const negative = { 0: 1, length: -4294967295 };
  assert.same(every(negative, stop), true, 'negative length');
  let stopped = false;
  try {
    every({ 0: 1, length: 1 }, stop);
  } catch (error) {
    stopped = error === 1;
  }
  assert.true(stopped, 'stops when the callback throws');
  if (stopped) {
    const large = { 0: 1, length: 4294967296 };
    assert.throws(() => every(large, stop), error => error === 1, 'length of 2 ** 32');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    const visited = [];
    assert.true(every(shrinking, (value, key) => {
      shrinking.length = 1;
      visited.push(key, value);
      return true;
    }));
    assert.deepEqual(visited, [0, 1, 2, 'inherited'], 'visits inherited elements after the callback shortens the array');
  }
  if (STRICT) {
    assert.throws(() => every(null, () => { /* empty */ }), TypeError);
    assert.throws(() => every(undefined, () => { /* empty */ }), TypeError);
  }
});
