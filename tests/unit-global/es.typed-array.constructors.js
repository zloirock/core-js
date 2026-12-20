import V8_VERSION from 'core-js-pure/internals/environment-v8-version';
import { DESCRIPTORS, NATIVE, RHINO, TYPED_ARRAYS } from '../helpers/constants.js';
import { checkIteratorNextReadOnce, checkIteratorStepErrors, createIterable } from '../helpers/helpers.js';

const { keys, getOwnPropertyDescriptor, getPrototypeOf, defineProperty, assign } = Object;

if (DESCRIPTORS) {
  for (const { name, TypedArray, bytes } of TYPED_ARRAYS) {
    QUnit.test(`${ name } constructor`, assert => {
      assert.isFunction(TypedArray);
      assert.arity(TypedArray, 3);
      assert.name(TypedArray, name);
      // Safari 5 bug
      if (NATIVE) assert.looksNative(TypedArray);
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
      if (NATIVE) assert.throws(() => new TypedArray(-1), RangeError, 'throws on -1');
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
      for (const value of [-0, -0.5]) {
        array = new TypedArray(new ArrayBuffer(8), value);
        assert.same(array.byteOffset, 0, '#byteOffset, negative zero or fraction without length');
        assert.same(array.byteLength, 8, '#byteLength, negative zero or fraction without length');
        assert.same(array.length, 8 / bytes, '#length, negative zero or fraction without length');
        array = new TypedArray(new ArrayBuffer(8), value, value);
        assert.same(array.byteOffset, 0, '#byteOffset, negative zero or fraction');
        assert.same(array.byteLength, 0, '#byteLength, negative zero or fraction');
        assert.same(array.length, 0, '#length, negative zero or fraction');
      }
      // V8 7.4-7.9 converts length first and accepts both offsets as zero on 32-bit x86.
      if (!(V8_VERSION >= 74 && V8_VERSION < 80)) for (const offset of [Infinity, 9007199254740992]) {
        let converted = false;
        const length = { valueOf() { return converted = true; } };
        assert.throws(() => new TypedArray(new ArrayBuffer(8), offset, length), RangeError, 'invalid byteOffset');
        // V8 6.5-7.3 converts length first for 2 ** 53.
        if (offset === Infinity || !(V8_VERSION >= 65 && V8_VERSION < 74)) {
          assert.false(converted, 'invalid offset is rejected before length');
        }
      }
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
      if (NATIVE) {
        if (bytes !== 1) {
          // fails in Opera 12
          assert.throws(() => new TypedArray(new ArrayBuffer(9)), RangeError, 'If bufferByteLength modulo elementSize ≠ 0, throw a RangeError exception');
        }
        assert.throws(() => new TypedArray(new ArrayBuffer(8), 16), RangeError, 'If newByteLength < 0, throw a RangeError exception');
        assert.throws(() => new TypedArray(new ArrayBuffer(24), 8, 24), RangeError, 'If offset+newByteLength > bufferByteLength, throw a RangeError exception');
      } else { // FF bug - TypeError instead of RangeError
        assert.throws(() => new TypedArray(new ArrayBuffer(8), 16), 'If newByteLength < 0, throw a RangeError exception');
        assert.throws(() => new TypedArray(new ArrayBuffer(24), 8, 24), 'If offset+newByteLength > bufferByteLength, throw a RangeError exception');
      }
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

    QUnit.test(`${ name } descriptors`, assert => {
      const array = new TypedArray(2);
      const descriptor = getOwnPropertyDescriptor(array, 0);
      // Rhino 1.7.13-1.9.3 returns undefined for typed array element descriptors.
      if (!RHINO || descriptor !== undefined) {
        const base = NATIVE ? {
          writable: true,
          enumerable: true,
          configurable: false,
        } : {
          writable: descriptor.writable,
          enumerable: true,
          configurable: descriptor.configurable,
        };
        assert.deepEqual(getOwnPropertyDescriptor(array, 0), assign({
          value: 0,
        }, base), 'Object.getOwnPropertyDescriptor');
        if (NATIVE) {
          // fails in old WebKit
          assert.arrayEqual(keys(array), ['0', '1'], 'Object.keys');
          const results = [];
          for (const key in array) results.push(key);
          // fails in old WebKit
          assert.arrayEqual(results, ['0', '1'], 'for-in');
          defineProperty(array, 0, {
            value: 1,
            writable: true,
            enumerable: true,
            configurable: false,
          });
          array[0] = array[1] = 2.5;
          assert.deepEqual(getOwnPropertyDescriptor(array, 0), assign({
            value: array[1],
          }, base), 'Object.defineProperty, valid descriptor #1');
          defineProperty(array, 0, {
            value: 1,
          });
          array[0] = array[1] = 3.5;
          assert.deepEqual(getOwnPropertyDescriptor(array, 0), assign({
            value: array[1],
          }, base), 'Object.defineProperty, valid descriptor #2');
          assert.throws(() => defineProperty(array, 0, {
            value: 2,
            writable: false,
            enumerable: true,
            configurable: false,
          }), 'Object.defineProperty, invalid descriptor #1');
          assert.throws(() => defineProperty(array, 0, {
            value: 2,
            writable: true,
            enumerable: false,
            configurable: false,
          }), 'Object.defineProperty, invalid descriptor #2');
          assert.throws(() => defineProperty(array, 0, {
            get() {
              return 2;
            },
          }), 'Object.defineProperty, invalid descriptor #3');
        }
      }
      assert.throws(() => defineProperty(array, 0, {
        value: 2,
        get() {
          return 2;
        },
      }), 'Object.defineProperty, invalid descriptor #4');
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
    });

    QUnit.test(`${ name }.sham`, assert => {
      if (TypedArray.sham) assert.required(`${ name }.sham flag exists`);
      else assert.required(`${ name }.sham flag missed`);
    });
  }
}
