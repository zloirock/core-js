import { PROTO, STRICT_CALL } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

QUnit.test('Array#lastIndexOf', assert => {
  const { lastIndexOf } = Array.prototype;
  assert.isFunction(lastIndexOf);
  assert.arity(lastIndexOf, 1);
  assert.name(lastIndexOf, 'lastIndexOf');
  assert.looksNative(lastIndexOf);
  assert.nonEnumerable(Array.prototype, 'lastIndexOf');
  assert.same([1, 1, 1].lastIndexOf(1), 2);
  assert.same([1, 1].lastIndexOf(1, undefined), 0, 'explicit undefined as fromIndex');
  assert.same([1, 2, 3].lastIndexOf(3, 1), -1);
  assert.same([1, 2, 3].lastIndexOf(2, 1), 1);
  assert.same([1, 2, 3].lastIndexOf(2, -3), -1);
  assert.same([1, 2, 3].lastIndexOf(1, -4), -1);
  assert.same([1, 2, 3].lastIndexOf(2, -2), 1);
  assert.same([NaN].lastIndexOf(NaN), -1);
  assert.same(Array(1).lastIndexOf(undefined), -1, 'skips holes');
  assert.same([undefined].lastIndexOf(undefined), 0, 'finds an explicit undefined');
  assert.same([1, 2, 3].concat(Array(2)).lastIndexOf(2), 1);
  assert.same([1].lastIndexOf(1, -0), 0, "shouldn't return negative zero");
  assert.same([].lastIndexOf(1, { valueOf() { throw new Error(); } }), -1, 'does not convert fromIndex of an empty array');
  assert.same([1, 1, 1].lastIndexOf(1, { valueOf() { return 1; } }), 1, 'converts object fromIndex of a non-empty array');
  assert.same(lastIndexOf.call({ 0: 1, length: -1 }, 1, 0), -1, 'uses ToLength for negative length');
  assert.same(lastIndexOf.call({ 0: 1, length: -1 }, 1, '0'), -1, 'uses ToLength with primitive fromIndex');
  assert.same(lastIndexOf.call({ 0: 1, length: 4294967296 }, 1, 0), 0, 'uses ToLength at 2 ** 32');
  assert.same(
    lastIndexOf.call({ 0: 1, 2147483646: 1, 4294967294: 1, 4294967295: 1, 4294967296: 1, length: 4294967297 }, 1, 4294967296),
    4294967296,
    'uses ToLength above 2 ** 32',
  );
  if (PROTO) {
    for (const value of ['inherited', undefined]) {
      const array = createInheritingArray({ 2: value });
      assert.same(array.lastIndexOf(value, { valueOf() {
        array.length = 1;
        return 2;
      } }), 2, `finds inherited ${ value } after the conversion of fromIndex shortens the array`);
    }
  }
  if (STRICT_CALL) {
    assert.throws(() => lastIndexOf.call(null, 0), TypeError);
    assert.throws(() => lastIndexOf.call(undefined, 0), TypeError);
  }
});
