import { DESCRIPTORS, FIREFOX_FLAT_MAP_BUG, HAS_FALSY_CALLABLE, PROTO, STRICT } from '../helpers/constants.js';
import { createSpeciesShrinkingArray } from '../helpers/helpers.js';

import Symbol from 'core-js-pure/es/symbol';
import flatMap from 'core-js-pure/es/array/flat-map';

QUnit.test('Array#flatMap', assert => {
  assert.isFunction(flatMap);
  assert.deepEqual(flatMap([], it => it), []);
  assert.deepEqual(flatMap([1, 2, 3], it => it), [1, 2, 3]);
  assert.deepEqual(flatMap([1, 2, 3], it => [it, it]), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual(flatMap([1, 2, 3], it => [[it], [it]]), [[1], [1], [2], [2], [3], [3]]);
  assert.deepEqual(flatMap([1, [2, 3]], () => 1), [1, 1]);
  // eslint-disable-next-line no-sparse-arrays -- testing
  assert.same(flatMap([1, 2], it => [it, , it]).length, 4, 'skips holes of arrays returned by the callback');
  if (HAS_FALSY_CALLABLE && !FIREFOX_FLAT_MAP_BUG) {
    // Older browsers use the second argument as a subindex.
    const source = [0];
    const expected = [document.all(0, 0, source)];
    assert.deepEqual(flatMap(source, document.all), expected, 'calls document.all as the mapper');
    assert.deepEqual(flatMap(source, document.all, {}), expected, 'calls document.all with a thisArg');
  }
  const cycle = [];
  cycle[0] = cycle;
  assert.same(flatMap(cycle, it => it)[0], cycle, 'flattens a cyclic result only one level');
  let array = [1];
  const context = {};
  flatMap(array, function (value, index, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(index, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
    return value;
  }, context);
  if (STRICT) {
    assert.throws(() => flatMap(null, it => it), TypeError);
    assert.throws(() => flatMap(undefined, it => it), TypeError);
  }
  assert.returns(() => flatMap({ length: -1 }, () => {
    throw new Error();
  }).length, 0, 'uses ToLength');
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { foo: 1 };
  } };
  assert.same(flatMap(array, it => it).foo, 1, '@@species');
  array[0] = 1;
  assert.false('length' in flatMap(array, it => it), 'does not set length on the species result');
  if (DESCRIPTORS && PROTO) {
    assert.same(flatMap(createSpeciesShrinkingArray(), it => it)[1], 'inherited', 'copies inherited elements after species lookup');
  }
});
