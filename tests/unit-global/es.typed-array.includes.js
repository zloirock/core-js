import { DESCRIPTORS, GLOBAL, TYPED_ARRAYS } from '../helpers/constants.js';

if (DESCRIPTORS) QUnit.test('%TypedArrayPrototype%.includes', assert => {
  // we can't implement %TypedArrayPrototype% in all engines, so run all tests for each typed array constructor
  for (const { name, TypedArray } of TYPED_ARRAYS) {
    const { includes } = TypedArray.prototype;
    assert.isFunction(includes, `${ name }::includes is function`);
    assert.arity(includes, 1, `${ name }::includes arity is 1`);
    assert.name(includes, 'includes', `${ name }::includes name is 'includes'`);
    assert.looksNative(includes, `${ name }::includes looks native`);
    assert.true(new TypedArray([1, 1, 1]).includes(1));
    assert.false(new TypedArray([1, 2, 3]).includes(1, 1));
    assert.true(new TypedArray([1, 2, 3]).includes(2, 1));
    assert.false(new TypedArray([1, 2, 3]).includes(2, -1));
    assert.true(new TypedArray([1, 2, 3]).includes(2, -2));
    assert.false(new TypedArray(0).includes(), 'without arguments on an empty array');
    assert.false(new TypedArray([0, 1]).includes(), 'without arguments');
    assert.false(new TypedArray(0).includes(1, { valueOf() { throw new Error(); } }), 'does not convert fromIndex of an empty array');
    assert.throws(() => new TypedArray([1]).includes('x', { valueOf() { throw new RangeError(); } }), RangeError, 'converts fromIndex for non-numeric searchElement');
    assert.throws(() => new TypedArray([1]).includes(undefined, { valueOf() { throw new RangeError(); } }), RangeError, 'converts fromIndex for undefined searchElement');
    let calls = 0;
    assert.false(new TypedArray([1]).includes('x', { valueOf() { return calls++; } }), 'returns false after converting fromIndex for non-numeric searchElement');
    assert.same(calls, 1, 'converts fromIndex once for non-numeric searchElement');
    assert.throws(() => includes.call([]), TypeError, "isn't generic without arguments");
    assert.throws(() => includes.call([1], 1), "isn't generic");
    assert.throws(() => includes.call([], 1, 0), TypeError, "isn't generic with fromIndex");
  }
  if (GLOBAL.BigInt64Array) {
    assert.throws(
      () => new GLOBAL.BigInt64Array(1).includes('x', { valueOf() { throw new RangeError(); } }),
      RangeError,
      'BigInt64Array::includes converts fromIndex for non-numeric searchElement',
    );
  }
});
