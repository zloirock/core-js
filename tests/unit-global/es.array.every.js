import { PROTO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

QUnit.test('Array#every', assert => {
  const { every } = Array.prototype;
  assert.isFunction(every);
  assert.arity(every, 1);
  assert.name(every, 'every');
  assert.looksNative(every);
  assert.nonEnumerable(Array.prototype, 'every');
  let array = [1];
  const context = {};
  array.every(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.true(Array(1).every(() => assert.avoid()), 'skips holes');
  let count = 0;
  assert.false([1, 2, 3].every(() => ++count !== 1));
  assert.same(count, 1, 'stops after the first false result');
  assert.true([1, 2, 3].every(it => typeof it == 'number'));
  assert.true([1, 2, 3].every(it => it < 4));
  assert.false([1, 2, 3].every(it => it < 3));
  assert.false([1, 2, 3].every(it => typeof it == 'string'));
  assert.true([1, 2, 3].every(function () {
    return +this === 1;
  }, 1));
  let result = '';
  [1, 2, 3].every((value, key) => result += key);
  assert.same(result, '012');
  array = [1, 2, 3];
  assert.true(array.every((value, key, that) => that === array));
  function stop(value) { throw value; }
  const negative = { 0: 1, length: -4294967295 };
  assert.same(every.call(negative, stop), true, 'negative length');
  let stopped = false;
  try {
    every.call({ 0: 1, length: 1 }, stop);
  } catch (error) {
    stopped = error === 1;
  }
  assert.true(stopped, 'stops when the callback throws');
  if (stopped) {
    const large = { 0: 1, length: 4294967296 };
    assert.throws(() => every.call(large, stop), error => error === 1, 'length of 2 ** 32');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    const visited = [];
    assert.true(shrinking.every((value, key) => {
      shrinking.length = 1;
      visited.push(key, value);
      return true;
    }));
    assert.deepEqual(visited, [0, 1, 2, 'inherited'], 'visits inherited elements after the callback shortens the array');
  }
  if (STRICT) {
    assert.throws(() => every.call(null, () => { /* empty */ }), TypeError);
    assert.throws(() => every.call(undefined, () => { /* empty */ }), TypeError);
  }
});
