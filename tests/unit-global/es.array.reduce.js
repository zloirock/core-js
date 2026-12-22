import { PROTO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

QUnit.test('Array#reduce', assert => {
  const { reduce } = Array.prototype;
  assert.isFunction(reduce);
  assert.arity(reduce, 1);
  assert.name(reduce, 'reduce');
  assert.looksNative(reduce);
  assert.nonEnumerable(Array.prototype, 'reduce');
  const array = [1];
  const accumulator = {};
  array.reduce(function (memo, value, key, that) {
    assert.same(arguments.length, 4, 'correct number of callback arguments');
    assert.same(memo, accumulator, 'correct callback accumulator');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
  }, accumulator);
  assert.same([1, 2, 3].reduce((a, b) => a + b, 1), 7, 'works with initial accumulator');
  [1, 2].reduce((memo, value, key) => {
    assert.same(memo, 1, 'correct default accumulator');
    assert.same(value, 2, 'correct start value without initial accumulator');
    assert.same(key, 1, 'correct start index without initial accumulator');
  });
  assert.same([1, 2, 3].reduce((a, b) => a + b), 6, 'works without initial accumulator');
  let values = '';
  let keys = '';
  [1, 2, 3].reduce((memo, value, key) => {
    values += value;
    keys += key;
  }, 0);
  assert.same(values, '123', 'correct order #1');
  assert.same(keys, '012', 'correct order #2');
  // eslint-disable-next-line no-sparse-arrays -- testing
  const sparse = [1, , 3];
  assert.same(sparse.reduce((memo, value, index) => memo + index, ''), '02', 'skips holes');
  assert.same(reduce.call({
    0: 1,
    1: 2,
    length: 2,
  }, (a, b) => a + b), 3, 'generic');
  assert.throws(() => reduce.call([], () => { /* empty */ }), TypeError);
  assert.same(reduce.call([], () => assert.avoid(), undefined), undefined, 'explicit undefined is an initial value');
  assert.throws(() => reduce.call(Array(5), () => { /* empty */ }), TypeError);
  function stop(memo, value) { throw value; }
  const negative = { 0: 1, length: -4294967295 };
  assert.same(reduce.call(negative, stop, 7), 7, 'negative length');
  assert.throws(() => reduce.call(negative, stop), TypeError, 'negative length without an initial value');
  let stopped = false;
  try {
    reduce.call({ 0: 1, length: 1 }, stop, 0);
  } catch (error) {
    stopped = error === 1;
  }
  assert.true(stopped, 'stops when the callback throws');
  if (stopped) {
    const large = { 0: 1, length: 4294967296 };
    assert.throws(() => reduce.call(large, stop, 0), error => error === 1, 'length of 2 ** 32');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    const visited = shrinking.reduce((memo, value, key) => {
      shrinking.length = 1;
      memo.push(key, value);
      return memo;
    }, []);
    assert.deepEqual(visited, [0, 1, 2, 'inherited'], 'visits inherited elements after the callback shortens the array');
  }
  if (STRICT) {
    assert.throws(() => reduce.call(null, () => { /* empty */ }, 1), TypeError);
    assert.throws(() => reduce.call(undefined, () => { /* empty */ }, 1), TypeError);
  }
});
