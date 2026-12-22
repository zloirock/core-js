import { PROTO, STRICT_CALL } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

QUnit.test('Array#indexOf', assert => {
  const { indexOf } = Array.prototype;
  assert.isFunction(indexOf);
  assert.arity(indexOf, 1);
  assert.name(indexOf, 'indexOf');
  assert.looksNative(indexOf);
  assert.nonEnumerable(Array.prototype, 'indexOf');
  assert.same([1, 1, 1].indexOf(1), 0);
  assert.same([1, 2, 3].indexOf(1, 1), -1);
  assert.same([1, 2, 3].indexOf(2, 1), 1);
  assert.same([1, 2, 3].indexOf(2, -1), -1);
  assert.same([1, 2, 3].indexOf(2, -2), 1);
  assert.same([NaN].indexOf(NaN), -1);
  assert.same(Array(2).concat([1, 2, 3]).indexOf(2), 3);
  assert.same(Array(1).indexOf(undefined), -1);
  assert.same([1].indexOf(1, -0), 0, "shouldn't return negative zero");
  assert.same([].indexOf(1, { valueOf() { throw new Error(); } }), -1, 'does not convert fromIndex of an empty array');
  assert.same([1, 1, 1].indexOf(1, { valueOf() { return 1; } }), 1, 'converts object fromIndex of a non-empty array');
  assert.same(indexOf.call({ 0: 1, length: -1 }, 1), -1, 'uses ToLength for negative length');
  assert.same(indexOf.call({ 0: 1, length: -1 }, 1, '0'), -1, 'uses ToLength with primitive fromIndex');
  assert.same(indexOf.call({ 0: 1, length: 4294967296 }, 1), 0, 'uses ToLength at 2 ** 32');
  assert.same(indexOf.call({ 0: 1, 4294967296: 1, length: 4294967297 }, 1, 4294967296), 4294967296, 'uses ToLength above 2 ** 32');
  for (const fromIndex of [-(2 ** 31) - 1, `-${ 2 ** 32 - 1 }`]) {
    assert.same(indexOf.call([1], 1, fromIndex), 0, `large negative fromIndex ${ fromIndex }`);
  }
  if (PROTO) {
    for (const value of ['inherited', undefined]) {
      const array = createInheritingArray({ 2: value });
      assert.same(array.indexOf(value, { valueOf() {
        array.length = 1;
        return 0;
      } }), 2, `finds inherited ${ value } after the conversion of fromIndex shortens the array`);
    }
  }
  if (STRICT_CALL) {
    assert.throws(() => indexOf.call(null, 0), TypeError);
    assert.throws(() => indexOf.call(undefined, 0), TypeError);
  }
});
