import { TYPED_ARRAYS, TYPED_ARRAYS_WITH_BIG_INT } from '../helpers/constants.js';
import { checkIteratorNextReadOnce, checkIteratorStepErrors, createIterable } from '../helpers/helpers.js';

const { getOwnPropertyDescriptor, getPrototypeOf } = Object;

QUnit.test('%TypedArray% inheritance', assert => {
  const Intrinsic = getPrototypeOf(Int8Array);
  const prototype = getPrototypeOf(Int8Array.prototype);
  assert.notSame(Intrinsic, Function.prototype);
  assert.notSame(prototype, Object.prototype);
  assert.same(Intrinsic.prototype, prototype);
  assert.same(prototype.constructor, Intrinsic);
  // Firefox 37-39 throws Error instead of TypeError.
  assert.throws(() => new Intrinsic(), 'abstract constructor');

  // Test each class separately because old WebKit can retain own prototype methods and old V8 can retain own static methods.
  for (const { name, TypedArray } of TYPED_ARRAYS_WITH_BIG_INT) {
    assert.same(getPrototypeOf(TypedArray), Intrinsic, `${ name } constructor parent`);
    assert.same(getPrototypeOf(TypedArray.prototype), prototype, `${ name } prototype parent`);
    assert.false(Object.hasOwn(TypedArray.prototype, 'at'), `${ name }#at is inherited`);
    for (const key of ['at', 'map', 'set', 'slice', 'subarray', 'values']) {
      assert.same(TypedArray.prototype[key], prototype[key], `${ name }#${ key } is shared`);
    }
  }
});

for (const { name, TypedArray, bytes } of TYPED_ARRAYS) {
  QUnit.test(`${ name } constructor`, assert => {
    assert.isFunction(TypedArray);
    assert.arity(TypedArray, 3);
    assert.name(TypedArray, name);
    assert.looksNative(TypedArray);
    assert.same(TypedArray.BYTES_PER_ELEMENT, bytes, `${ name }.BYTES_PER_ELEMENT`);
    let array = new TypedArray(4);
    assert.same(array.BYTES_PER_ELEMENT, bytes, '#BYTES_PER_ELEMENT');
    assert.same(array.byteOffset, 0, `${ name }#byteOffset, passed number`);
    assert.same(array.byteLength, 4 * bytes, '#byteLength, passed number');
    assert.arrayEqual(array, [0, 0, 0, 0], 'correct values, passed number');
    assert.notThrows(() => {
      // throws in IE / Edge / FF
      array = new TypedArray('0x4');
      assert.same(array.byteOffset, 0, '#byteOffset, passed string');
      assert.same(array.byteLength, 4 * bytes, '#byteLength, passed string');
      assert.arrayEqual(array, [0, 0, 0, 0], 'correct values, passed string');
    }, 'passed string');
    assert.notThrows(() => {
      // throws in IE / Edge / FF
      array = new TypedArray(true);
      assert.same(array.byteOffset, 0, '#byteOffset, passed boolean');
      assert.same(array.byteLength, 1 * bytes, '#byteLength, passed boolean');
      assert.arrayEqual(array, [0], 'correct values, passed boolean');
    }, 'passed boolean');
    assert.notThrows(() => {
      array = new TypedArray();
      assert.same(array.byteOffset, 0, '#byteOffset, without arguments');
      assert.same(array.byteLength, 0, '#byteLength, without arguments');
      assert.arrayEqual(array, [], 'correct values, without arguments');
    }, 'without arguments');
    assert.notThrows(() => {
      array = new TypedArray(undefined);
      assert.same(array.byteOffset, 0, '#byteOffset, passed undefined');
      assert.same(array.byteLength, 0, '#byteLength, passed undefined');
      assert.arrayEqual(array, [], 'correct values, passed undefined');
    }, 'passed undefined');
    assert.notThrows(() => {
      array = new TypedArray(-0);
      assert.same(array.byteOffset, 0, '#byteOffset, passed -0');
      assert.same(array.byteLength, 0, '#byteLength, passed -0');
      assert.arrayEqual(array, [], 'correct values, passed -0');
    }, 'passed -0');
    assert.notThrows(() => {
      array = new TypedArray(NaN);
      assert.same(array.byteOffset, 0, '#byteOffset, passed NaN');
      assert.same(array.byteLength, 0, '#byteLength, passed NaN');
      assert.arrayEqual(array, [], 'correct values, passed NaN');
    }, 'passed NaN');
    assert.notThrows(() => {
      array = new TypedArray(1.5);
      assert.same(array.byteOffset, 0, '#byteOffset, passed 1.5');
      assert.same(array.byteLength, 1 * bytes, '#byteLength, passed 1.5');
      assert.arrayEqual(array, [0], 'correct values, passed 1.5');
    }, 'passed 1.5');
    assert.throws(() => new TypedArray(-1), RangeError, 'throws on -1');
    assert.notThrows(() => {
      array = new TypedArray(null);
      assert.same(array.byteOffset, 0, '#byteOffset, passed null');
      assert.same(array.byteLength, 0, '#byteLength, passed null');
      assert.arrayEqual(array, [], 'correct values, passed null');
    }, 'passed null');
    array = new TypedArray([1, 2, 3, 4]);
    assert.same(array.byteOffset, 0, '#byteOffset, passed array');
    assert.same(array.byteLength, 4 * bytes, '#byteLength, passed array');
    assert.arrayEqual(array, [1, 2, 3, 4], 'correct values, passed array');
    array = new TypedArray({
      0: 1,
      1: 2,
      2: 3,
      3: 4,
      length: 4,
    });
    assert.same(array.byteOffset, 0, '#byteOffset, passed array-like');
    assert.same(array.byteLength, 4 * bytes, '#byteLength, passed array-like');
    assert.arrayEqual(array, [1, 2, 3, 4], 'correct values, passed array-like');
    assert.notThrows(() => {
      // throws in IE / Edge
      array = new TypedArray({});
      assert.same(array.byteOffset, 0, '#byteOffset, passed empty object (also array-like case)');
      assert.same(array.byteLength, 0, '#byteLength, passed empty object (also array-like case)');
      assert.arrayEqual(array, [], 'correct values, passed empty object (also array-like case)');
    }, 'passed empty object (also array-like case)');
    assert.notThrows(() => {
      array = new TypedArray(createIterable([1, 2, 3, 4]));
      assert.same(array.byteOffset, 0, '#byteOffset, passed iterable');
      assert.same(array.byteLength, 4 * bytes, '#byteLength, passed iterable');
      assert.arrayEqual(array, [1, 2, 3, 4], 'correct values, passed iterable');
    }, 'passed iterable');
    assert.notThrows(() => {
      array = new TypedArray([{ valueOf() { return 2; } }]);
      assert.same(array.byteOffset, 0, '#byteOffset, passed array with object convertible to primitive');
      assert.same(array.byteLength, bytes, '#byteLength, passed array with object convertible to primitive');
      assert.arrayEqual(array, [2], 'correct values, passed array with object convertible to primitive');
    }, 'passed array with object convertible to primitive');
    assert.notThrows(() => {
      array = new TypedArray(createIterable([{ valueOf() { return 2; } }]));
      assert.same(array.byteOffset, 0, '#byteOffset, passed iterable with object convertible to primitive');
      assert.same(array.byteLength, bytes, '#byteLength, passed iterable with object convertible to primitive');
      assert.arrayEqual(array, [2], 'correct values, passed iterable with object convertible to primitive');
    }, 'passed iterable with object convertible to primitive');
    array = new TypedArray(new TypedArray([1, 2, 3, 4]));
    assert.same(array.byteOffset, 0, '#byteOffset, passed typed array');
    assert.same(array.byteLength, 4 * bytes, '#byteLength, passed typed array');
    assert.arrayEqual(array, [1, 2, 3, 4], 'correct values, passed typed array');
    const fake = new TypedArray([1, 2, 3, 4]);
    fake[Symbol.iterator] = function () {
      return createIterable([4, 3, 2, 1])[Symbol.iterator]();
    };
    array = new TypedArray(fake);
    assert.same(array.byteOffset, 0, '#byteOffset, passed typed array with custom iterator');
    assert.same(array.byteLength, 4 * bytes, '#byteLength, passed typed array with custom iterator');
    // https://issues.chromium.org/issues/42207904
    assert.arrayEqual(array, [1, 2, 3, 4], 'correct values, passed typed array with custom iterator');
    array = new TypedArray(new ArrayBuffer(8));
    assert.same(array.byteOffset, 0, '#byteOffset, passed buffer');
    assert.same(array.byteLength, 8, '#byteLength, passed buffer');
    assert.same(array.length, 8 / bytes, 'correct length, passed buffer');
    array = new TypedArray(new ArrayBuffer(16), 8);
    assert.same(array.byteOffset, 8, '#byteOffset, passed buffer and byteOffset');
    assert.same(array.byteLength, 8, '#byteLength, passed buffer and byteOffset');
    assert.same(array.length, 8 / bytes, 'correct length, passed buffer and byteOffset');
    array = new TypedArray(new ArrayBuffer(24), 8, 8 / bytes);
    assert.same(array.byteOffset, 8, '#byteOffset, passed buffer, byteOffset and length');
    assert.same(array.byteLength, 8, '#byteLength, passed buffer, byteOffset and length');
    assert.same(array.length, 8 / bytes, 'correct length, passed buffer, byteOffset and length');
    array = new TypedArray(new ArrayBuffer(8), undefined);
    assert.same(array.byteOffset, 0, '#byteOffset, passed buffer and undefined');
    assert.same(array.byteLength, 8, '#byteLength, passed buffer and undefined');
    assert.same(array.length, 8 / bytes, 'correct length, passed buffer and undefined');
    array = new TypedArray(new ArrayBuffer(16), 8, undefined);
    assert.same(array.byteOffset, 8, '#byteOffset, passed buffer, byteOffset and undefined');
    assert.same(array.byteLength, 8, '#byteLength, passed buffer, byteOffset and undefined');
    assert.same(array.length, 8 / bytes, 'correct length, passed buffer, byteOffset and undefined');
    array = new TypedArray(new ArrayBuffer(8), 8);
    assert.same(array.byteOffset, 8, '#byteOffset, passed buffer and byteOffset with buffer length');
    assert.same(array.byteLength, 0, '#byteLength, passed buffer and byteOffset with buffer length');
    assert.arrayEqual(array, [], 'correct values, passed buffer and byteOffset with buffer length');
    // FF bug - TypeError instead of RangeError
    assert.throws(() => new TypedArray(new ArrayBuffer(8), -1), RangeError, 'If offset < 0, throw a RangeError exception');
    if (bytes !== 1) {
      // FF bug - TypeError instead of RangeError
      assert.throws(() => new TypedArray(new ArrayBuffer(8), 3), RangeError, 'If offset modulo elementSize ≠ 0, throw a RangeError exception');
    }
    if (bytes !== 1) {
      // FF bug - TypeError instead of RangeError
      assert.throws(() => new TypedArray(new ArrayBuffer(9)), 'If bufferByteLength modulo elementSize ≠ 0, throw a RangeError exception');
    }
    // FF bug - TypeError instead of RangeError
    assert.throws(() => new TypedArray(new ArrayBuffer(8), 16), 'If newByteLength < 0, throw a RangeError exception');
    assert.throws(() => new TypedArray(new ArrayBuffer(24), 8, 24), 'If offset+newByteLength > bufferByteLength, throw a RangeError exception');
    // eslint-disable-next-line sonarjs/inconsistent-function-call -- required for testing
    assert.throws(() => TypedArray(1), TypeError, 'throws without `new`');
    assert.same(TypedArray[Symbol.species], TypedArray, '@@species');
  });

  QUnit.test(`${ name } constructor, abrupt iterator steps`, assert => {
    checkIteratorStepErrors(assert, iterable => new TypedArray(iterable));
  });

  QUnit.test(`${ name } constructor, iterator protocol`, assert => {
    checkIteratorNextReadOnce(assert, iterable => new TypedArray(iterable));
  });

  QUnit.test(`${ name } @@toStringTag`, assert => {
    const TypedArrayPrototype = getPrototypeOf(TypedArray.prototype);
    const descriptor = getOwnPropertyDescriptor(TypedArrayPrototype, Symbol.toStringTag);
    const getter = descriptor.get;
    assert.isFunction(getter);
    assert.same(getter.call(new Int8Array(1)), 'Int8Array');
    assert.same(getter.call(new TypedArray(1)), name);
    assert.same(getter.call([]), undefined);
    assert.same(getter.call({}), undefined);
    assert.same(getter.call(), undefined);
    assert.same(getter.call(Object.create(TypedArray.prototype)), undefined, 'ignores an object with a typed array prototype');
    assert.same(getter.call(new DataView(new ArrayBuffer(8))), undefined, 'ignores a DataView');
  });
}
