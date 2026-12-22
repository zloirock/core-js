import { SAFARI_INCLUDES_FROM_INDEX_BUG, STRICT } from '../helpers/constants.js';

QUnit.test('Array#includes', assert => {
  const { includes } = Array.prototype;
  assert.isFunction(includes);
  assert.name(includes, 'includes');
  assert.arity(includes, 1);
  assert.looksNative(includes);
  assert.nonEnumerable(Array.prototype, 'includes');
  const object = {};
  const array = [1, 2, 3, -0, object];
  assert.true(array.includes(1));
  assert.true(array.includes(-0));
  assert.true(array.includes(0));
  assert.true(array.includes(object));
  assert.false(array.includes(4));
  assert.false(array.includes(-0.5));
  assert.false(array.includes({}));
  assert.true(Array(1).includes(undefined));
  assert.true([NaN].includes(NaN));
  // Hermes < 0.13 compares NaN bits
  // eslint-disable-next-line math/no-static-nan-calculations -- testing
  const nan = parseFloat('x');
  const zero = [].length;
  assert.true([nan].includes(-nan), 'NaN with the sign bit finds NaN');
  assert.true([-nan].includes(nan), 'NaN finds NaN with the sign bit');
  assert.true([zero / zero].includes(nan), 'NaN finds NaN from arithmetic');
  assert.true([1, -nan].includes(nan, 1), 'NaN at fromIndex');
  assert.false([-nan, 1].includes(nan, 1), 'NaN before fromIndex');
  assert.false([nan].includes(zero), '0 is not NaN');
  assert.true(array.includes(2, undefined), 'undefined fromIndex');
  assert.false(array.includes(1, 1), 'value before fromIndex');
  assert.true(array.includes(object, -1), 'negative fromIndex');
  // https://bugs.webkit.org/show_bug.cgi?id=309342
  // eslint-disable-next-line no-sparse-arrays -- testing
  assert.false([, 1].includes(undefined, 1), '`Array#includes(undefined, fromIndex)` should not find holes before fromIndex');
  assert.false([].includes(1, { valueOf() { throw new Error(); } }), 'does not convert fromIndex of an empty array');
  for (const fromIndex of [1, '1', 2]) {
    assert.false(includes.call({ length: 1 }, undefined, fromIndex), `array-like, undefined, fromIndex ${ fromIndex }`);
  }
  assert.true(includes.call({ length: 2 }, undefined, 1), 'array-like, missing element');
  if (!SAFARI_INCLUDES_FROM_INDEX_BUG) {
    assert.false(includes.call({ length: 1 }, undefined, Infinity), 'array-like, undefined, infinite fromIndex');
    assert.true(includes.call([1], 1, -(2 ** 31) - 1), 'large negative fromIndex');
    assert.false(includes.call([1], 1, Infinity), 'infinite fromIndex');
  }
  for (const fromIndex of [0, 1, 2]) {
    const shrinking = [1, 2];
    assert.same(shrinking.includes(undefined, { valueOf() {
      shrinking.length = 0;
      return fromIndex;
    } }), fromIndex < 2, `uses the original length after the conversion of fromIndex ${ fromIndex } shortens the array`);
  }
  if (STRICT) {
    assert.throws(() => includes.call(null, 0), TypeError);
    assert.throws(() => includes.call(undefined, 0), TypeError);
  }
  assert.true(Array.prototype[Symbol.unscopables].includes, 'In Array#@@unscopables');
});
