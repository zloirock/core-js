import { STRICT } from '../helpers/constants.js';

QUnit.test('Array#toReversed', assert => {
  const { toReversed } = Array.prototype;

  assert.isFunction(toReversed);
  assert.arity(toReversed, 0);
  assert.name(toReversed, 'toReversed');
  assert.looksNative(toReversed);
  assert.nonEnumerable(Array.prototype, 'toReversed');

  let array = [1, 2];
  assert.notSame(array.toReversed(), array, 'immutable');

  assert.deepEqual([1, 2.2, 3.3].toReversed(), [3.3, 2.2, 1], 'basic');

  const object = {};

  array = {
    0: undefined,
    1: 2,
    2: 1,
    3: 'X',
    4: -1,
    5: 'a',
    6: true,
    7: object,
    8: NaN,
    10: Infinity,
    length: 11,
  };

  const expected = [
    Infinity,
    undefined,
    NaN,
    object,
    true,
    'a',
    -1,
    'X',
    1,
    2,
    undefined,
  ];

  const reversed = toReversed.call(array);
  assert.deepEqual(reversed, expected, 'non-array target');
  assert.true(Object.hasOwn(reversed, 1), 'creates an own property for the hole');
  assert.true(Object.hasOwn(reversed, 10), 'copies an explicit undefined');

  array = [1];
  // eslint-disable-next-line object-shorthand -- constructor
  array.constructor = { [Symbol.species]: function () {
    return { foo: 1 };
  } };
  assert.true(array.toReversed() instanceof Array, 'non-generic');

  if (STRICT) {
    assert.throws(() => toReversed.call(null), TypeError);
    assert.throws(() => toReversed.call(undefined), TypeError);
  }

  assert.true(Array.prototype[Symbol.unscopables].toReversed, 'In Array#@@unscopables');
});
