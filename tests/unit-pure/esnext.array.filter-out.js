// TODO: Remove from `core-js@4`
import { STRICT } from '../helpers/constants.js';

import Symbol from 'core-js-pure/es/symbol';
import filterOut from 'core-js-pure/full/array/filter-out';

QUnit.test('Array#filterOut', assert => {
  assert.isFunction(filterOut);
  let array = [1];
  const context = {};
  filterOut(array, function (value, key, that) {
    assert.same(arguments.length, 3, 'correct number of callback arguments');
    assert.same(value, 1, 'correct value in callback');
    assert.same(key, 0, 'correct index in callback');
    assert.same(that, array, 'correct link to array in callback');
    assert.same(this, context, 'correct callback context');
  }, context);
  assert.deepEqual(filterOut(Array(1), () => assert.avoid()), [], 'skips holes');
  assert.deepEqual(filterOut([1, 2, 3, 'q', {}, 4, true, 5], it => typeof it != 'number'), [1, 2, 3, 4, 5]);
  if (STRICT) {
    assert.throws(() => filterOut(null, () => { /* empty */ }), TypeError);
    assert.throws(() => filterOut(undefined, () => { /* empty */ }), TypeError);
  }
  assert.notThrows(() => filterOut({ length: -1, 0: 1 }, () => {
    throw new Error();
  }), 'uses ToLength');
  array = [];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { length: 3 };
  } };
  assert.deepEqual(filterOut(array, Boolean), { length: 3 }, '@@species');
  array[0] = 7;
  assert.deepEqual(filterOut(array, () => false), { 0: 7, length: 3 }, 'writes from index 0 without changing the species result length');
});
