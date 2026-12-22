import { SAFARI_INCLUDES_FROM_INDEX_BUG, STRICT } from '../helpers/constants.js';

import includes from 'core-js-pure/es/array/includes';

QUnit.test('Array#includes', assert => {
  assert.isFunction(includes);
  const object = {};
  const array = [1, 2, 3, -0, object];
  assert.true(includes(array, 1));
  assert.true(includes(array, -0));
  assert.true(includes(array, 0));
  assert.true(includes(array, object));
  assert.false(includes(array, 4));
  assert.false(includes(array, -0.5));
  assert.false(includes(array, {}));
  assert.true(includes(Array(1), undefined));
  assert.true(includes([NaN], NaN));
  // Hermes < 0.13 compares NaN bits
  // eslint-disable-next-line math/no-static-nan-calculations -- testing
  const nan = parseFloat('x');
  const zero = [].length;
  assert.true(includes([nan], -nan), 'NaN with the sign bit finds NaN');
  assert.true(includes([-nan], nan), 'NaN finds NaN with the sign bit');
  assert.true(includes([zero / zero], nan), 'NaN finds NaN from arithmetic');
  assert.true(includes([1, -nan], nan, 1), 'NaN at fromIndex');
  assert.false(includes([-nan, 1], nan, 1), 'NaN before fromIndex');
  assert.false(includes([nan], zero), '0 is not NaN');
  assert.true(includes(array, 2, undefined), 'undefined fromIndex');
  assert.false(includes(array, 1, 1), 'value before fromIndex');
  assert.true(includes(array, object, -1), 'negative fromIndex');
  // https://bugs.webkit.org/show_bug.cgi?id=309342
  // eslint-disable-next-line no-sparse-arrays -- testing
  assert.false(includes([, 1], undefined, 1), '`Array#includes(undefined, fromIndex)` should not find holes before fromIndex');
  assert.false(includes([], 1, { valueOf() { throw new Error(); } }), 'does not convert fromIndex of an empty array');
  for (const fromIndex of [1, '1', 2]) {
    assert.false(includes({ length: 1 }, undefined, fromIndex), `array-like, undefined, fromIndex ${ fromIndex }`);
  }
  assert.true(includes({ length: 2 }, undefined, 1), 'array-like, missing element');
  if (!SAFARI_INCLUDES_FROM_INDEX_BUG) {
    assert.false(includes({ length: 1 }, undefined, Infinity), 'array-like, undefined, infinite fromIndex');
    assert.true(includes([1], 1, -(2 ** 31) - 1), 'large negative fromIndex');
    assert.false(includes([1], 1, Infinity), 'infinite fromIndex');
  }
  for (const fromIndex of [0, 1, 2]) {
    const shrinking = [1, 2];
    assert.same(includes(shrinking, undefined, { valueOf() {
      shrinking.length = 0;
      return fromIndex;
    } }), fromIndex < 2, `uses the original length after the conversion of fromIndex ${ fromIndex } shortens the array`);
  }
  if (STRICT) {
    assert.throws(() => includes(null, 0), TypeError);
    assert.throws(() => includes(undefined, 0), TypeError);
  }
});
