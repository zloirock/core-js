import { PROTO, STRICT_CALL } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

import lastIndexOf from 'core-js-pure/es/array/last-index-of';

QUnit.test('Array#lastIndexOf', assert => {
  assert.isFunction(lastIndexOf);
  assert.same(lastIndexOf([1, 1, 1], 1), 2);
  assert.same(lastIndexOf([1, 1], 1, undefined), 0, 'explicit undefined as fromIndex');
  assert.same(lastIndexOf([1, 2, 3], 3, 1), -1);
  assert.same(lastIndexOf([1, 2, 3], 2, 1), 1);
  assert.same(lastIndexOf([1, 2, 3], 2, -3), -1);
  assert.same(lastIndexOf([1, 2, 3], 1, -4), -1);
  assert.same(lastIndexOf([1, 2, 3], 2, -2), 1);
  assert.same(lastIndexOf([NaN], NaN), -1);
  assert.same(lastIndexOf(Array(1), undefined), -1, 'skips holes');
  assert.same(lastIndexOf([undefined], undefined), 0, 'finds an explicit undefined');
  assert.same(lastIndexOf([1, 2, 3].concat(Array(2)), 2), 1);
  assert.same(lastIndexOf([1], 1, -0), 0, "shouldn't return negative zero");
  assert.same(lastIndexOf([], 1, { valueOf() { throw new Error(); } }), -1, 'does not convert fromIndex of an empty array');
  assert.same(lastIndexOf([1, 1, 1], 1, { valueOf() { return 1; } }), 1, 'converts object fromIndex of a non-empty array');
  assert.same(lastIndexOf({ 0: 1, length: -1 }, 1, 0), -1, 'uses ToLength for negative length');
  assert.same(lastIndexOf({ 0: 1, length: -1 }, 1, '0'), -1, 'uses ToLength with primitive fromIndex');
  assert.same(lastIndexOf({ 0: 1, length: 4294967296 }, 1, 0), 0, 'uses ToLength at 2 ** 32');
  assert.same(
    lastIndexOf({ 0: 1, 2147483646: 1, 4294967294: 1, 4294967295: 1, 4294967296: 1, length: 4294967297 }, 1, 4294967296),
    4294967296,
    'uses ToLength above 2 ** 32',
  );
  if (PROTO) {
    for (const value of ['inherited', undefined]) {
      const array = createInheritingArray({ 2: value });
      assert.same(lastIndexOf(array, value, { valueOf() {
        array.length = 1;
        return 2;
      } }), 2, `finds inherited ${ value } after the conversion of fromIndex shortens the array`);
    }
  }
  if (STRICT_CALL) {
    assert.throws(() => lastIndexOf(null, 0), TypeError);
    assert.throws(() => lastIndexOf(undefined, 0), TypeError);
  }
});
