import { PROTO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

import reduce from 'core-js-pure/es/array/reduce';

QUnit.test('Array#reduce', assert => {
  assert.isFunction(reduce);
  const array = [1];
  const accumulator = {};
  reduce(array, function (memo, value, key, that) {
    assert.same(arguments.length, 4, 'correct number of callback arguments');
    assert.same(memo, accumulator, 'correct callback accumulator');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
  }, accumulator);
  assert.same(reduce([1, 2, 3], (a, b) => a + b, 1), 7, 'works with initial accumulator');
  reduce([1, 2], (memo, value, key) => {
    assert.same(memo, 1, 'correct default accumulator');
    assert.same(value, 2, 'correct start value without initial accumulator');
    assert.same(key, 1, 'correct start index without initial accumulator');
  });
  assert.same(reduce([1, 2, 3], (a, b) => a + b), 6, 'works without initial accumulator');
  let values = '';
  let keys = '';
  reduce([1, 2, 3], (memo, value, key) => {
    values += value;
    keys += key;
  }, 0);
  assert.same(values, '123', 'correct order #1');
  assert.same(keys, '012', 'correct order #2');
  // eslint-disable-next-line no-sparse-arrays -- testing
  const sparse = [1, , 3];
  assert.same(reduce(sparse, (memo, value, index) => memo + index, ''), '02', 'skips holes');
  assert.same(reduce({
    0: 1,
    1: 2,
    length: 2,
  }, (a, b) => a + b), 3, 'generic');
  assert.throws(() => reduce([], () => { /* empty */ }), TypeError);
  assert.same(reduce([], () => assert.avoid(), undefined), undefined, 'explicit undefined is an initial value');
  assert.throws(() => reduce(Array(5), () => { /* empty */ }), TypeError);
  function stop(memo, value) { throw value; }
  const negative = { 0: 1, length: -4294967295 };
  assert.same(reduce(negative, stop, 7), 7, 'negative length');
  assert.throws(() => reduce(negative, stop), TypeError, 'negative length without an initial value');
  let stopped = false;
  try {
    reduce({ 0: 1, length: 1 }, stop, 0);
  } catch (error) {
    stopped = error === 1;
  }
  assert.true(stopped, 'stops when the callback throws');
  if (stopped) {
    const large = { 0: 1, length: 4294967296 };
    assert.throws(() => reduce(large, stop, 0), error => error === 1, 'length of 2 ** 32');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    const visited = reduce(shrinking, (memo, value, key) => {
      shrinking.length = 1;
      memo.push(key, value);
      return memo;
    }, []);
    assert.deepEqual(visited, [0, 1, 2, 'inherited'], 'visits inherited elements after the callback shortens the array');
  }
  if (STRICT) {
    assert.throws(() => reduce(null, () => { /* empty */ }, 1), TypeError);
    assert.throws(() => reduce(undefined, () => { /* empty */ }, 1), TypeError);
  }
});
