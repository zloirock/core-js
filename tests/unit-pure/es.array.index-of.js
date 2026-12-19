import { STRICT_CALL } from '../helpers/constants.js';
import indexOf from '@core-js/pure/es/array/index-of';

QUnit.test('Array#indexOf', assert => {
  assert.isFunction(indexOf);

  assert.same(indexOf([1, 1, 1], 1), 0);
  assert.same(indexOf([1, 2, 3], 1, 1), -1);
  assert.same(indexOf([1, 2, 3], 2, 1), 1);
  assert.same(indexOf([1, 2, 3], 2, -1), -1);
  assert.same(indexOf([1, 2, 3], 2, -2), 1);
  assert.same(indexOf([NaN], NaN), -1);
  assert.same(indexOf(Array(2).concat([1, 2, 3]), 2), 3);
  assert.same(indexOf(Array(1), undefined), -1);
  assert.same(indexOf([1], 1, -0), 0, "shouldn't return negative zero");
  assert.same(indexOf([], 1, { valueOf() { throw new Error(); } }), -1, 'does not convert fromIndex of an empty array');
  assert.same(indexOf([1, 1, 1], 1, { valueOf() { return 1; } }), 1, 'converts object fromIndex of a non-empty array');
  assert.same(indexOf({ 0: 1, length: -1 }, 1), -1, 'uses ToLength for negative length');
  assert.same(indexOf({ 0: 1, length: -1 }, 1, '0'), -1, 'uses ToLength with primitive fromIndex');
  assert.same(indexOf({ 0: 1, length: 4294967296 }, 1), 0, 'uses ToLength at 2 ** 32');
  assert.same(indexOf({ 0: 1, 4294967296: 1, length: 4294967297 }, 1, 4294967296), 4294967296, 'uses ToLength above 2 ** 32');

  if (STRICT_CALL) {
    assert.throws(() => indexOf(null, 0), TypeError);
    assert.throws(() => indexOf(undefined, 0), TypeError);
  }
});
