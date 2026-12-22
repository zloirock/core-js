import { PROTO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

QUnit.test('Array#some', assert => {
  const { some } = Array.prototype;
  assert.isFunction(some);
  assert.arity(some, 1);
  assert.name(some, 'some');
  assert.looksNative(some);
  assert.nonEnumerable(Array.prototype, 'some');
  let array = [1];
  const context = {};
  array.some(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.false(Array(1).some(() => assert.avoid()), 'skips holes');
  let count = 0;
  assert.true([1, 2, 3].some(() => ++count === 1));
  assert.same(count, 1, 'stops after the first true result');
  assert.true([1, '2', 3].some(value => typeof value == 'number'));
  assert.true([1, 2, 3].some(value => value < 3));
  assert.false([1, 2, 3].some(value => value < 0));
  assert.false([1, 2, 3].some(value => typeof value == 'string'));
  assert.false([1, 2, 3].some(function () {
    return +this !== 1;
  }, 1));
  let result = '';
  [1, 2, 3].some((value, key) => {
    result += key;
    return false;
  });
  assert.same(result, '012');
  array = [1, 2, 3];
  assert.false(array.some((value, key, that) => that !== array));
  function stop(value) { throw value; }
  const negative = { 0: 1, length: -4294967295 };
  assert.same(some.call(negative, stop), false, 'negative length');
  let stopped = false;
  try {
    some.call({ 0: 1, length: 1 }, stop);
  } catch (error) {
    stopped = error === 1;
  }
  assert.true(stopped, 'stops when the callback throws');
  if (stopped) {
    const large = { 0: 1, length: 4294967296 };
    assert.throws(() => some.call(large, stop), error => error === 1, 'length of 2 ** 32');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    const visited = [];
    assert.false(shrinking.some((value, key) => {
      shrinking.length = 1;
      visited.push(key, value);
      return false;
    }));
    assert.deepEqual(visited, [0, 1, 2, 'inherited'], 'visits inherited elements after the callback shortens the array');
  }
  if (STRICT) {
    assert.throws(() => some.call(null, () => { /* empty */ }), TypeError);
    assert.throws(() => some.call(undefined, () => { /* empty */ }), TypeError);
  }
});
