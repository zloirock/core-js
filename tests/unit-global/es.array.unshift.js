import { DESCRIPTORS, REDEFINABLE_ARRAY_LENGTH_DESCRIPTOR, SAFARI_ARRAY_INDEX_WRITE_BUG, STRICT } from '../helpers/constants.js';

const { defineProperty, preventExtensions } = Object;

QUnit.test('Array#unshift', assert => {
  const { unshift } = Array.prototype;
  assert.isFunction(unshift);
  assert.arity(unshift, 1);
  assert.name(unshift, 'unshift');
  assert.looksNative(unshift);
  assert.nonEnumerable(Array.prototype, 'unshift');

  assert.same(unshift.call([1], 0), 2, 'proper result');

  let touched = false;
  if (DESCRIPTORS) {
    function accessor() { touched = true; }
    unshift.call(defineProperty({ length: 1 }, 0, { get: accessor, set: accessor }));
    assert.false(touched, 'elements are not touched without arguments');
  }

  // an implementation that moves elements without arguments would iterate up to this length
  if (!touched) {
    const object = { length: 0x100000000 };
    assert.same(unshift.call(object), 0x100000000, 'proper ToLength #1');
    assert.same(object.length, 0x100000000, 'proper ToLength #2');
  }

  const array = [1, 2];
  assert.same(unshift.call(array, 3, 4), 4, 'some arguments, result');
  assert.arrayEqual(array, [3, 4, 1, 2], 'some arguments, content');
  assert.same(unshift.call(array), 4, 'without arguments, result');
  assert.arrayEqual(array, [3, 4, 1, 2], 'without arguments, content');

  // eslint-disable-next-line no-sparse-arrays -- testing
  const sparse = [1, , 3];
  unshift.call(sparse, 0);
  assert.same(sparse[0], 0, 'sparse array, new element');
  assert.same(sparse[1], 1, 'sparse array, moved element #1');
  assert.false(2 in sparse, 'sparse array, moved hole');
  assert.same(sparse[3], 3, 'sparse array, moved element #2');

  const holes = Array(2);
  unshift.call(holes, 0);
  assert.same(holes.length, 3, 'holes moved past the end, length');
  assert.false(1 in holes, 'holes moved past the end, #1');
  assert.false(2 in holes, 'holes moved past the end, #2');

  const arrayLike = { 0: 1, 1: 2, length: 2 };
  assert.same(unshift.call(arrayLike, 3, 4), 4, 'array-like, result');
  assert.deepEqual(arrayLike, { 0: 3, 1: 4, 2: 1, 3: 2, length: 4 }, 'array-like, content');

  const sparseLike = { 0: 1, 2: 3, length: 3 };
  unshift.call(sparseLike, 0);
  assert.deepEqual(sparseLike, { 0: 0, 1: 1, 3: 3, length: 4 }, 'sparse array-like, content');

  if (STRICT) {
    if (REDEFINABLE_ARRAY_LENGTH_DESCRIPTOR) {
      assert.throws(() => unshift.call(defineProperty([], 'length', { writable: false }), 1), TypeError, 'non-writable length, with arg');
      assert.throws(() => unshift.call(defineProperty([], 'length', { writable: false })), TypeError, 'non-writable length, without arg');
    }

    if (DESCRIPTORS && !SAFARI_ARRAY_INDEX_WRITE_BUG) {
      assert.throws(() => unshift.call(preventExtensions([1]), 0), TypeError, 'non-extensible array');
      assert.throws(() => unshift.call(defineProperty([1, 2], 1, { writable: false }), 0), TypeError, 'non-writable element');
    }

    assert.throws(() => unshift.call(null), TypeError);
    assert.throws(() => unshift.call(undefined), TypeError);
  }
});
