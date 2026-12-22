import { DESCRIPTORS, PROTO, RHINO, STRICT } from '../helpers/constants.js';
import { createInheritingArray } from '../helpers/helpers.js';

const { create, defineProperty } = Object;

QUnit.test('Array#copyWithin', assert => {
  const { copyWithin } = Array.prototype;
  assert.isFunction(copyWithin);
  assert.arity(copyWithin, 2);
  assert.name(copyWithin, 'copyWithin');
  assert.looksNative(copyWithin);
  const array = [1];
  assert.same(array.copyWithin(0), array);
  assert.nonEnumerable(Array.prototype, 'copyWithin');
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(0, 3), [4, 5, 3, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(1, 3), [1, 4, 5, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(1, 2), [1, 3, 4, 5, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(2, 2), [1, 2, 3, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(0, 3, 4), [4, 2, 3, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(1, 3, 4), [1, 4, 3, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(1, 2, 4), [1, 3, 4, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(0, -2), [4, 5, 3, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(0, -2, -1), [4, 2, 3, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(-4, -3, -2), [1, 3, 3, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(-4, -3, -1), [1, 3, 4, 4, 5]);
  assert.deepEqual([1, 2, 3, 4, 5].copyWithin(-4, -3), [1, 3, 4, 5, 5]);
  const sparse = Array(3);
  sparse[2] = 3;
  sparse.copyWithin(0, 1);
  assert.false(0 in sparse, 'sparse array, hole copied over a missing element');
  assert.same(sparse[1], 3, 'sparse array, copied element');
  sparse.copyWithin(1, 0, 1);
  assert.false(1 in sparse, 'copying a hole deletes an existing element');

  const object = create({ 1: 'inherited' });
  object.length = 2;
  object[0] = undefined;
  copyWithin.call(object, 1, 0);
  assert.true(Object.hasOwn(object, 1), 'explicit undefined shadows an inherited element');
  assert.same(object[1], undefined);

  if (DESCRIPTORS) {
    const source = [undefined, 1];
    defineProperty(source, 0, { value: undefined, writable: true, enumerable: true, configurable: true });
    copyWithin.call(source, 1, 0);
    assert.true(Object.hasOwn(source, 1), 'explicit undefined replaces an own element');
    assert.same(source[1], undefined);
  }
  // Rhino's native copyWithin ignores a failed delete in callbacks called from the non-strict QUnit code
  if (DESCRIPTORS && !RHINO) {
    assert.throws(() => defineProperty(Array(2), 0, { value: 1 }).copyWithin(0, 1), TypeError, 'non-configurable element');
  }
  if (PROTO) {
    const shrinking = createInheritingArray();
    shrinking.copyWithin(0, { valueOf() {
      shrinking.length = 1;
      return -1;
    } });
    assert.same(shrinking[0], 'inherited', 'copies inherited elements after the conversion of an argument shortens the array');
  }
  if (STRICT) {
    assert.throws(() => copyWithin.call(null, 0), TypeError);
    assert.throws(() => copyWithin.call(undefined, 0), TypeError);
  }
  assert.true(Array.prototype[Symbol.unscopables].copyWithin, 'In Array#@@unscopables');
});
