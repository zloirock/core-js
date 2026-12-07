import { DESCRIPTORS, GLOBAL, TYPED_ARRAYS } from '../helpers/constants.js';

if (DESCRIPTORS) QUnit.test('%TypedArrayPrototype%.lastIndexOf', assert => {
  // we can't implement %TypedArrayPrototype% in all engines, so run all tests for each typed array constructor
  for (const { name, TypedArray } of TYPED_ARRAYS) {
    const { lastIndexOf } = TypedArray.prototype;
    assert.isFunction(lastIndexOf, `${ name }::lastIndexOf is function`);
    assert.arity(lastIndexOf, 1, `${ name }::lastIndexOf arity is 1`);
    assert.name(lastIndexOf, 'lastIndexOf', `${ name }::lastIndexOf name is 'lastIndexOf'`);
    assert.looksNative(lastIndexOf, `${ name }::lastIndexOf looks native`);
    assert.same(new TypedArray([1, 1, 1]).lastIndexOf(1), 2);
    assert.same(new TypedArray([1, 1]).lastIndexOf(1, undefined), 0, 'explicit undefined as fromIndex');
    assert.same(new TypedArray([0, 1]).lastIndexOf(1, undefined), -1, 'explicit undefined does not search past index 0');
    assert.same(new TypedArray([1, 2, 3]).lastIndexOf(3, 1), -1);
    assert.same(new TypedArray([1, 2, 3]).lastIndexOf(2, 1), 1);
    assert.same(new TypedArray([1, 2, 3]).lastIndexOf(2, -3), -1);
    assert.same(new TypedArray([1, 2, 3]).lastIndexOf(2, -2), 1);
    assert.same(new TypedArray([1]).lastIndexOf(1, -0), 0, "shouldn't return negative zero");
    assert.same(new TypedArray(0).lastIndexOf(), -1, 'without arguments on an empty array');
    assert.same(new TypedArray([0, 1]).lastIndexOf(), -1, 'without arguments');
    assert.same(new TypedArray(0).lastIndexOf(1, { valueOf() { throw new Error(); } }), -1, 'does not convert fromIndex of an empty array');
    assert.throws(() => new TypedArray([1]).lastIndexOf('x', { valueOf() { throw new RangeError(); } }), RangeError, 'converts fromIndex for non-numeric searchElement');
    assert.throws(() => new TypedArray([1]).lastIndexOf(undefined, { valueOf() { throw new RangeError(); } }), RangeError, 'converts fromIndex for undefined searchElement');
    let calls = 0;
    assert.same(new TypedArray([1]).lastIndexOf('x', { valueOf() { return calls++; } }), -1, 'returns -1 after converting fromIndex for non-numeric searchElement');
    assert.same(calls, 1, 'converts fromIndex once for non-numeric searchElement');
    assert.throws(() => lastIndexOf.call([]), TypeError, "isn't generic without arguments");
    assert.throws(() => lastIndexOf.call([1], 1), "isn't generic");
    assert.throws(() => lastIndexOf.call([], 1, 0), TypeError, "isn't generic with fromIndex");
  }
  if (GLOBAL.BigInt64Array) {
    assert.throws(
      () => new GLOBAL.BigInt64Array(1).lastIndexOf('x', { valueOf() { throw new RangeError(); } }),
      RangeError,
      'BigInt64Array::lastIndexOf converts fromIndex for non-numeric searchElement',
    );
  }
});
