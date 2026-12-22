import { DESCRIPTORS, PROTO, RHINO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

import copyWithin from 'core-js-pure/es/array/copy-within';
import create from 'core-js-pure/es/object/create';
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

  const object = create({ 1: 'inherited' });
  object.length = 2;
  object[0] = undefined;
  copyWithin(object, 1, 0);
  assert.true(Object.prototype.hasOwnProperty.call(object, 1), 'explicit undefined shadows an inherited element');
  assert.same(object[1], undefined);

  if (DESCRIPTORS) {
    const source = [undefined, 1];
    defineProperty(source, 0, { value: undefined, writable: true, enumerable: true, configurable: true });
    copyWithin(source, 1, 0);
    assert.true(Object.prototype.hasOwnProperty.call(source, 1), 'explicit undefined replaces an own element');
    assert.same(source[1], undefined);
  }
  // Rhino's native copyWithin ignores a failed delete in callbacks called from the non-strict QUnit code
  if (DESCRIPTORS && !RHINO) {
    assert.throws(() => copyWithin(defineProperty(Array(2), 0, { value: 1 }), 0, 1), TypeError, 'non-configurable element');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    copyWithin(shrinking, 0, { valueOf() {
      shrinking.length = 1;
      return -1;
    } });
    assert.same(shrinking[0], 'inherited', 'copies inherited elements after the conversion of an argument shortens the array');
  }
  if (STRICT) {
    assert.throws(() => copyWithin(null, 0), TypeError);
    assert.throws(() => copyWithin(undefined, 0), TypeError);
  }
});
