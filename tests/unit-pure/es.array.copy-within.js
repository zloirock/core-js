import { DESCRIPTORS, RHINO, STRICT } from '../helpers/constants.js';

import copyWithin from 'core-js-pure/es/array/copy-within';
import defineProperty from 'core-js-pure/es/object/define-property';

QUnit.test('Array#copyWithin', assert => {
  assert.isFunction(copyWithin);
  const array = [1];
  assert.same(copyWithin(array, 0), array);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 0, 3), [4, 5, 3, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 1, 3), [1, 4, 5, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 1, 2), [1, 3, 4, 5, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 2, 2), [1, 2, 3, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 0, 3, 4), [4, 2, 3, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 1, 3, 4), [1, 4, 3, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 1, 2, 4), [1, 3, 4, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 0, -2), [4, 5, 3, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], 0, -2, -1), [4, 2, 3, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], -4, -3, -2), [1, 3, 3, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], -4, -3, -1), [1, 3, 4, 4, 5]);
  assert.deepEqual(copyWithin([1, 2, 3, 4, 5], -4, -3), [1, 3, 4, 5, 5]);
  const sparse = Array(3);
  sparse[2] = 3;
  copyWithin(sparse, 0, 1);
  assert.false(0 in sparse, 'sparse array, hole copied over a missing element');
  assert.same(sparse[1], 3, 'sparse array, copied element');
  copyWithin(sparse, 1, 0, 1);
  assert.false(1 in sparse, 'copying a hole deletes an existing element');
  // Rhino's native copyWithin ignores a failed delete in callbacks called from the non-strict QUnit code
  if (DESCRIPTORS && !RHINO) {
    assert.throws(() => copyWithin(defineProperty(Array(2), 0, { value: 1 }), 0, 1), TypeError, 'non-configurable element');
  }
  if (STRICT) {
    assert.throws(() => copyWithin(null, 0), TypeError);
    assert.throws(() => copyWithin(undefined, 0), TypeError);
  }
});
