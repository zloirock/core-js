import { STRICT } from '../helpers/constants.js';

QUnit.test('Array#includes', assert => {
  const { includes } = Array.prototype;
  assert.isFunction(includes);
  assert.name(includes, 'includes');
  assert.arity(includes, 1);
  assert.looksNative(includes);
  assert.nonEnumerable(Array.prototype, 'includes');
  const object = {};
  // eslint-disable-next-line unicorn/prefer-set-has -- testing Array#includes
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
  // https://bugs.webkit.org/show_bug.cgi?id=309342
  // eslint-disable-next-line no-sparse-arrays -- testing
  assert.false([, 1].includes(undefined, 1), '`Array#includes(undefined, fromIndex)` should not find holes before fromIndex');
  assert.false([].includes(1, { valueOf() { throw new Error(); } }), 'does not convert fromIndex of an empty array');
  if (STRICT) {
    assert.throws(() => includes.call(null, 0), TypeError);
    assert.throws(() => includes.call(undefined, 0), TypeError);
  }
  assert.true(Array.prototype[Symbol.unscopables].includes, 'In Array#@@unscopables');
});
