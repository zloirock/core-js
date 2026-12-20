/* eslint-disable unicorn/prefer-array-flat -- required for testing */
import { DESCRIPTORS, FIREFOX_FLAT_MAP_BUG, HAS_FALSY_CALLABLE, PROTO, STRICT } from '../helpers/constants.js';
import { createSpeciesShrinkingArray } from '../helpers/helpers.js';

QUnit.test('Array#flatMap', assert => {
  const { flatMap } = Array.prototype;
  assert.isFunction(flatMap);
  assert.name(flatMap, 'flatMap');
  assert.arity(flatMap, 1);
  assert.looksNative(flatMap);
  assert.nonEnumerable(Array.prototype, 'flatMap');
  assert.deepEqual([].flatMap(it => it), []);
  assert.deepEqual([1, 2, 3].flatMap(it => it), [1, 2, 3]);
  assert.deepEqual([1, 2, 3].flatMap(it => [it, it]), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual([1, 2, 3].flatMap(it => [[it], [it]]), [[1], [1], [2], [2], [3], [3]]);
  assert.deepEqual([1, [2, 3]].flatMap(() => 1), [1, 1]);
  // eslint-disable-next-line no-sparse-arrays -- testing
  assert.same([1, 2].flatMap(it => [it, , it]).length, 4, 'skips holes of arrays returned by the callback');
  if (HAS_FALSY_CALLABLE && !FIREFOX_FLAT_MAP_BUG) {
    // Older browsers use the second argument as a subindex.
    const source = [0];
    const expected = [document.all(0, 0, source)];
    assert.deepEqual(source.flatMap(document.all), expected, 'calls document.all as the mapper');
    assert.deepEqual(source.flatMap(document.all, {}), expected, 'calls document.all with a thisArg');
  }
  const cycle = [];
  cycle[0] = cycle;
  assert.same(cycle.flatMap(it => it)[0], cycle, 'flattens a cyclic result only one level');
  let array = [1];
  const context = {};
  array.flatMap(function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
    return value;
  }, context);
  if (STRICT) {
    assert.throws(() => flatMap.call(null, it => it), TypeError);
    assert.throws(() => flatMap.call(undefined, it => it), TypeError);
  }
  assert.returns(() => flatMap.call({ length: -1 }, () => {
    throw new Error();
  }).length, 0, 'uses ToLength');
  assert.true(Array.prototype[Symbol.unscopables].flatMap, 'In Array#@@unscopables');
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { foo: 1 };
  } };
  // eslint-disable-next-line es/no-nonstandard-array-prototype-properties -- @@species
  assert.same(array.flatMap(it => it).foo, 1, '@@species');
  array[0] = 1;
  assert.false('length' in array.flatMap(it => it), 'does not set length on the species result');
  if (DESCRIPTORS && PROTO) {
    assert.same(createSpeciesShrinkingArray().flatMap(it => it)[1], 'inherited', 'copies inherited elements after species lookup');
  }
});
