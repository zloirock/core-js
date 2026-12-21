import { DESCRIPTORS, FIREFOX_ARRAY_CONSTRUCTOR_BUG, MAX_SAFE_INTEGER, PROTO, REDEFINABLE_ARRAY_LENGTH_DESCRIPTOR, STRICT } from '../helpers/constants.js';
import { createSpeciesShrinkingArray } from '../helpers/helpers.js';

const { defineProperty } = Object;

QUnit.test('Array#splice', assert => {
  const { splice } = Array.prototype;
  assert.isFunction(splice);
  assert.arity(splice, 2);
  assert.name(splice, 'splice');
  assert.looksNative(splice);
  assert.nonEnumerable(Array.prototype, 'splice');
  let array = [1, 2, 3, 4, 5];
  assert.deepEqual(array.splice(2), [3, 4, 5]);
  assert.deepEqual(array, [1, 2]);
  array = [1, 2, 3, 4, 5];
  assert.deepEqual(array.splice(-2), [4, 5]);
  assert.deepEqual(array, [1, 2, 3]);
  array = [1, 2, 3, 4, 5];
  assert.deepEqual(array.splice(2, 2), [3, 4]);
  assert.deepEqual(array, [1, 2, 5]);
  array = [1, 2, 3, 4, 5];
  // eslint-disable-next-line unicorn/no-unnecessary-splice -- test a negative delete count
  assert.deepEqual(array.splice(2, -2), []);
  assert.deepEqual(array, [1, 2, 3, 4, 5]);
  array = [1, 2, 3, 4, 5];
  assert.deepEqual(array.splice(2, 2, 6, 7), [3, 4]);
  assert.deepEqual(array, [1, 2, 6, 7, 5]);
  array = [1, 2];
  assert.deepEqual(splice.call(array), [], 'no arguments');
  assert.deepEqual(array, [1, 2], 'keeps the array intact');
  assert.deepEqual(splice.call(array, undefined), [1, 2], 'explicit undefined starts at zero');
  assert.deepEqual(array, [], 'empties the array');

  const arrayLike = { 0: 1, 1: 2, length: 2 };
  assert.deepEqual(splice.call(arrayLike), [], 'no arguments on an array-like');
  assert.deepEqual(arrayLike, { 0: 1, 1: 2, length: 2 }, 'keeps the array-like intact');
  assert.deepEqual(splice.call(arrayLike, undefined), [1, 2], 'explicit undefined on an array-like');
  assert.deepEqual(arrayLike, { length: 0 }, 'deletes the indexed properties');

  // ES6 semantics
  array = [0, 1, 2];
  assert.deepEqual(array.splice(0), [0, 1, 2]);
  array = [0, 1, 2];
  assert.deepEqual(array.splice(1), [1, 2]);
  array = [0, 1, 2];
  assert.deepEqual(array.splice(2), [2]);
  array = Array(3);
  array.splice(1, 1);
  assert.same(array.length, 2, 'holes moved left, length');
  assert.false(1 in array, 'holes moved left, element');
  array = Array(3);
  array.splice(1, 0, 1);
  assert.same(array.length, 4, 'holes moved right, length');
  assert.same(array[1], 1, 'holes moved right, inserted element');
  assert.false(2 in array, 'holes moved right, #1');
  assert.false(3 in array, 'holes moved right, #2');
  const sparse = { 0: 1, 3: 4, length: 4 };
  const removed = splice.call(sparse, 0, 2);
  assert.same(removed.length, 2, 'counts the hole among the removed elements');
  assert.same(removed[0], 1, 'copies the element before the hole');
  assert.false(Object.hasOwn(removed, 1), 'preserves the hole in the removed elements');
  assert.false(0 in sparse, 'moving a hole deletes the destination');
  assert.same(sparse[1], 4, 'moves the element after the hole');
  if (typeof Uint8Array == 'function') {
    let typedArray = new Uint8Array([4, 5]);
    assert.throws(() => splice.call(typedArray, 0, 2, 42), TypeError, 'typed array element');
    assert.arrayEqual(typedArray, [4, 5], 'does not insert after a failed deletion');
    typedArray = new Uint8Array([4, 5, 6]);
    assert.throws(() => splice.call(typedArray, 0, 2, 42), TypeError, 'typed array element after a shift');
    assert.arrayEqual(typedArray, [4, 6, 6], 'shifts before a failed deletion');
  }
  if (STRICT) {
    if (REDEFINABLE_ARRAY_LENGTH_DESCRIPTOR) {
      assert.throws(() => splice.call(defineProperty([1, 2, 3], 'length', { writable: false }), 1, 1), TypeError, 'non-writable length');
    }
    assert.throws(() => splice.call(null), TypeError);
    assert.throws(() => splice.call(undefined), TypeError);
  }
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function (length) {
    return { foo: length };
  } };
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties, unicorn/no-unnecessary-splice -- test species with no arguments
  assert.same(array.splice().foo, 0, '@@species');
  array[0] = 1;
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- @@species
  assert.same(array.splice(0).foo, 1, 'species receives the deletion count');
  if (DESCRIPTORS) {
    for (const onPrototype of PROTO && !FIREFOX_ARRAY_CONSTRUCTOR_BUG ? [false, true] : [false]) {
      const source = [1, 2];
      const writes = [];
      let beforeShift;
      let result = defineProperty({}, 'length', {
        set(length) {
          writes.push([length, this[0]]);
          beforeShift = source.join(',');
        },
      });
      function Species() {
        return result;
      }
      const holder = onPrototype ? Object.create(Array.prototype) : source;
      holder.constructor = { [Symbol.species]: Species };
      if (onPrototype) Object.setPrototypeOf(source, holder);
      splice.call(source, 0, 1);
      assert.deepEqual(writes, [[1, 1]], 'sets the result length once after copying the deleted element');
      assert.same(beforeShift, '1,2', 'sets the result length before shifting');
      assert.same(source.join(','), '2', 'shifts the source');
      result = defineProperty({}, 'length', { set() { throw new RangeError(); } });
      assert.throws(() => splice.call(source, 0, 1, 3), RangeError, 'result length setter throws on replacement');
      assert.same(result[0], 2, 'keeps the copied element when the result length setter throws');
      assert.same(source.join(','), '2', 'does not replace on failure');
      assert.throws(() => splice.call(source, 0, 0, 3), RangeError, 'result length setter throws on insertion');
      assert.same(source.join(','), '2', 'does not insert on failure');
      if (STRICT) {
        result = defineProperty({}, 'length', { value: 0, writable: false });
        assert.throws(() => splice.call(source, 0, 1), TypeError, 'non-writable result length');
        assert.same(source.join(','), '2', 'does not shift the source on failure');
      }
    }

    let speciesReads = 0;
    function Constructor() { /* empty */ }
    defineProperty(Constructor, Symbol.species, { get() {
      speciesReads++;
      return null;
    } });
    array = [1, 2];
    array.constructor = Constructor;
    assert.deepEqual(array.splice(0, 1, 3, 4), [1], 'uses the default species');
    assert.same(speciesReads, 1, 'reads species once');
  }
  if (DESCRIPTORS && PROTO) {
    assert.same(createSpeciesShrinkingArray().splice(0, 3)[2], 'inherited', 'copies inherited elements after species lookup');
  }
});

QUnit.test('Array#splice, maximum safe length', assert => {
  const object = { length: MAX_SAFE_INTEGER };
  assert.throws(() => Array.prototype.splice.call(object, -1, 1, 1, 2), TypeError, 'rejects overflow before writing');
  assert.same(object.length, MAX_SAFE_INTEGER, 'length unchanged on overflow');
  assert.false(MAX_SAFE_INTEGER - 1 in object, 'last index untouched');
  assert.false(MAX_SAFE_INTEGER in object, 'no index appended');
  assert.throws(() => Array.prototype.splice.call(object, MAX_SAFE_INTEGER, 0, 1), TypeError, 'one insertion can also overflow');
  assert.same(Array.prototype.splice.call(object, -4, 4, 1, 2, 3, 4).length, 4, 'balanced replacement at the limit');
  assert.same(object.length, MAX_SAFE_INTEGER, 'keeps the exact length');
  assert.same(object[MAX_SAFE_INTEGER - 1], 4, 'writes the last item');
});

QUnit.test('Array#splice, zero-length species', assert => {
  function check(array, args, onPrototype) {
    let calls = 0;
    function Species(length) {
      calls++;
      assert.same(length, 0, 'species receives positive zero');
      return {};
    }
    const constructor = { [Symbol.species]: Species };
    if (onPrototype) {
      const prototype = Object.create(Array.prototype);
      prototype.constructor = constructor;
      Object.setPrototypeOf(array, prototype);
    } else {
      array.constructor = constructor;
    }
    assert.same(Array.prototype.splice.apply(array, args).length, 0, 'the result gets positive zero length');
    assert.same(calls, 1, 'species is called once');
  }
  for (const args of [[], [0], [-0], [0, 0], [0, -0], [0, -0.5], [0, '-0'], [0, -1]]) check([], args);
  // V8 7.1 - 8.1 keep -0 only while elements follow the start
  for (const args of [[0, -0], [1, -0], [0, -0.5], [0, '-0'], [0, -0, 3], [0, -0, 3, 4]]) check([1, 2], args);
  if (PROTO && !FIREFOX_ARRAY_CONSTRUCTOR_BUG) {
    check([1, 2], [0, 0, 3], true);
    check([1, 2], [0, -0], true);
    check([1, 2], [0, '-0'], true);
  }
  // eslint-disable-next-line unicorn/no-unnecessary-splice -- test a negative zero delete count
  assert.same([1, 2].splice(0, -0).length, 0, 'plain array `-0` count gives positive zero length');
  assert.same([1, 2].splice(0, '-0').length, 0, 'plain array `"-0"` count gives positive zero length');
  assert.deepEqual([1, 2, 3].splice(1, '1'), [2], 'plain array string count');
  assert.same(Array.prototype.splice.call({ length: 2, 0: 1, 1: 2 }, 0, '-0').length, 0, 'array-like `"-0"` count gives positive zero length');
});
