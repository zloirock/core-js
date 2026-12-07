import { DESCRIPTORS, GLOBAL, TYPED_ARRAYS } from '../helpers/constants.js';

if (DESCRIPTORS) QUnit.test('%TypedArrayPrototype%.indexOf', assert => {
  // we can't implement %TypedArrayPrototype% in all engines, so run all tests for each typed array constructor
  for (const { name, TypedArray } of TYPED_ARRAYS) {
    const { indexOf } = TypedArray.prototype;
    assert.isFunction(indexOf, `${ name }::indexOf is function`);
    assert.arity(indexOf, 1, `${ name }::indexOf arity is 1`);
    assert.name(indexOf, 'indexOf', `${ name }::indexOf name is 'indexOf'`);
    assert.looksNative(indexOf, `${ name }::indexOf looks native`);
    assert.same(new TypedArray([1, 1, 1]).indexOf(1), 0);
    assert.same(new TypedArray([1, 2, 3]).indexOf(1, 1), -1);
    assert.same(new TypedArray([1, 2, 3]).indexOf(2, 1), 1);
    assert.same(new TypedArray([1, 2, 3]).indexOf(2, -1), -1);
    assert.same(new TypedArray([1, 2, 3]).indexOf(2, -2), 1);
    assert.same(new TypedArray([1]).indexOf(1, -0), 0, "shouldn't return negative zero");
    assert.same(new TypedArray(0).indexOf(), -1, 'without arguments on an empty array');
    assert.same(new TypedArray([0, 1]).indexOf(), -1, 'without arguments');
    assert.same(new TypedArray(0).indexOf(1, { valueOf() { throw new Error(); } }), -1, 'does not convert fromIndex of an empty array');
    assert.throws(() => new TypedArray([1]).indexOf('x', { valueOf() { throw new RangeError(); } }), RangeError, 'converts fromIndex for non-numeric searchElement');
    assert.throws(() => new TypedArray([1]).indexOf(undefined, { valueOf() { throw new RangeError(); } }), RangeError, 'converts fromIndex for undefined searchElement');
    let calls = 0;
    assert.same(new TypedArray([1]).indexOf('x', { valueOf() { return calls++; } }), -1, 'returns -1 after converting fromIndex for non-numeric searchElement');
    assert.same(calls, 1, 'converts fromIndex once for non-numeric searchElement');
    if (name.indexOf('Float') === 0) assert.same(new TypedArray([1, NaN]).indexOf(NaN), -1, 'does not find NaN');
    assert.throws(() => indexOf.call([]), TypeError, "isn't generic without arguments");
    assert.throws(() => indexOf.call([1], 1), "isn't generic");
    assert.throws(() => indexOf.call([], 1, 0), TypeError, "isn't generic with fromIndex");
  }
  if (GLOBAL.BigInt64Array) {
    assert.throws(
      () => new GLOBAL.BigInt64Array(1).indexOf('x', { valueOf() { throw new RangeError(); } }),
      RangeError,
      'BigInt64Array::indexOf converts fromIndex for non-numeric searchElement',
    );
  }
});
