import { DESCRIPTORS, PROTO, STRICT } from '../helpers/constants.js';
import { createSpeciesShrinkingArray } from '../helpers/helpers.js';

QUnit.test('Array#map', assert => {
  const { map } = Array.prototype;
  assert.isFunction(map);
  assert.arity(map, 1);
  assert.name(map, 'map');
  assert.looksNative(map);
  assert.nonEnumerable(Array.prototype, 'map');
  let array = [1];
  const context = {};
  array.map(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  // eslint-disable-next-line no-sparse-arrays -- testing
  const sparse = [1, , 3];
  const indices = [];
  const mapped = sparse.map((value, index) => {
    indices.push(index);
    return value * 2;
  });
  assert.deepEqual(indices, [0, 2], 'skips holes');
  assert.same(mapped.length, 3, 'preserves the length');
  assert.same(mapped[2], 6, 'maps the element after the hole at its original index');
  assert.false(Object.hasOwn(mapped, 1), 'preserves the hole');
  assert.deepEqual([1, 2, 3].map(value => value + 1), [2, 3, 4]);
  assert.deepEqual([1, 2, 3].map((value, key) => value + key), [1, 3, 5]);
  assert.deepEqual([1, 2, 3].map(function () {
    return +this;
  }, 2), [2, 2, 2]);
  if (STRICT) {
    assert.throws(() => map.call(null, () => { /* empty */ }), TypeError);
    assert.throws(() => map.call(undefined, () => { /* empty */ }), TypeError);
  }
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { foo: 1 };
  } };
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- @@species
  assert.same(array.map(Boolean).foo, 1, '@@species');
  const descriptor = DESCRIPTORS && Object.getOwnPropertyDescriptor(Array, Symbol.species);
  if (descriptor && descriptor.configurable) {
    Object.defineProperty(Array, Symbol.species, { configurable: true, get: () => function () {
      return { foo: 1 };
    } });
    try {
      // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- @@species
      assert.same([1].map(Boolean).foo, 1, '@@species of `Array` of the current realm');
    } finally {
      Object.defineProperty(Array, Symbol.species, descriptor);
    }
  }
  if (DESCRIPTORS && PROTO) {
    assert.same(createSpeciesShrinkingArray().map(it => it)[2], 'inherited', 'copies inherited elements after species lookup');
  }
});
