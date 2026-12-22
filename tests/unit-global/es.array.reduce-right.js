import { PROTO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

QUnit.test('Array#reduceRight', assert => {
  const { reduceRight } = Array.prototype;
  assert.isFunction(reduceRight);
  assert.arity(reduceRight, 1);
  assert.name(reduceRight, 'reduceRight');
  assert.looksNative(reduceRight);
  assert.nonEnumerable(Array.prototype, 'reduceRight');
  const array = [1];
  const accumulator = {};
  array.reduceRight(function (memo, value, key, that) {
    assert.same(arguments.length, 4, 'correct number of callback arguments');
    assert.same(memo, accumulator, 'correct callback accumulator');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
  }, accumulator);
  assert.same([1, 2, 3].reduceRight((a, b) => a + b, 1), 7, 'works with initial accumulator');
  [1, 2].reduceRight((memo, value, key) => {
    assert.same(memo, 2, 'correct default accumulator');
    assert.same(value, 1, 'correct start value without initial accumulator');
    assert.same(key, 0, 'correct start index without initial accumulator');
  });
  assert.same([1, 2, 3].reduceRight((a, b) => a + b), 6, 'works without initial accumulator');
  let values = '';
  let keys = '';
  [1, 2, 3].reduceRight((memo, value, key) => {
    values += value;
    keys += key;
  }, 0);
  assert.same(values, '321', 'correct order #1');
  assert.same(keys, '210', 'correct order #2');
  // eslint-disable-next-line no-sparse-arrays -- testing
  const sparse = [1, , 3];
  assert.same(sparse.reduceRight((memo, value, index) => memo + index, ''), '20', 'skips holes');
  assert.same(reduceRight.call({
    0: 1,
    1: 2,
    length: 2,
  }, (a, b) => a + b), 3, 'generic');
  assert.throws(() => reduceRight.call([], () => { /* empty */ }), TypeError);
  assert.same(reduceRight.call([], () => assert.avoid(), undefined), undefined, 'explicit undefined is an initial value');
  assert.throws(() => reduceRight.call(Array(5), () => { /* empty */ }), TypeError);
  function stop(memo, value) { throw value; }
  const negative = { 0: 1, length: -4294967295 };
  assert.same(reduceRight.call(negative, stop, 7), 7, 'negative length');
  assert.throws(() => reduceRight.call(negative, stop), TypeError, 'negative length without an initial value');
  let stopped = false;
  try {
    reduceRight.call({ 0: 1, length: 1 }, stop, 0);
  } catch (error) {
    stopped = error === 1;
  }
  assert.true(stopped, 'stops when the callback throws');
  if (stopped) {
    const large = { 0: 0, 1073741822: 0, 2147483646: 0, 2147483647: 0, 4294967294: 0, 4294967295: 1, length: 4294967296 };
    for (let i = 0x400000; i < large.length; i += 0x400000) large[i] = 0;
    assert.throws(() => reduceRight.call(large, stop, 0), error => error === 1, 'length of 2 ** 32');
  }
  if (PROTO) {
    const shrinking = createInheritingArray({ 0: 'inherited' });
    const visited = shrinking.reduceRight((memo, value, key) => {
      shrinking.length = 0;
      memo.push(key, value);
      return memo;
    }, []);
    assert.deepEqual(visited, [2, 3, 0, 'inherited'], 'visits inherited elements after the callback shortens the array');
    const indices = createInheritingArray({ 3: 'inherited', 4: 'inherited' }).reduceRight((memo, value, key) => memo + key, '');
    assert.same(indices, '210', 'ignores inherited elements beyond the length');
  }
  if (STRICT) {
    assert.throws(() => reduceRight.call(null, () => { /* empty */ }, 1), TypeError);
    assert.throws(() => reduceRight.call(undefined, () => { /* empty */ }, 1), TypeError);
  }
});
