import { createAsyncIterable, createIterable } from '../helpers/helpers.js';
import { DESCRIPTORS, STRICT_THIS, TYPED_ARRAYS } from '../helpers/constants.js';

if (DESCRIPTORS) {
  // we can't implement %TypedArray% in all engines, so run all tests for each typed array constructor
  for (const { name, TypedArray } of TYPED_ARRAYS) QUnit.test(`%TypedArray%.fromAsync, ${ name }`, assert => {
    const { fromAsync } = TypedArray;

    assert.isFunction(fromAsync);
    assert.arity(fromAsync, 1);
    assert.name(fromAsync, 'fromAsync');
    assert.looksNative(fromAsync);

    return TypedArray.fromAsync(createAsyncIterable([1, 2, 3]), it => it ** 2).then(it => {
      assert.arrayEqual(it, [1, 4, 9], 'async iterable and mapfn');
      return TypedArray.fromAsync(createAsyncIterable([1]), function (arg, index) {
        assert.same(this, STRICT_THIS, 'this');
        assert.same(arguments.length, 2, 'arguments length');
        assert.same(arg, 1, 'argument');
        assert.same(index, 0, 'index');
      });
    }).then(() => {
      return TypedArray.fromAsync(createAsyncIterable([1, 2, 3]));
    }).then(it => {
      assert.arrayEqual(it, [1, 2, 3], 'async iterable without mapfn');
      return TypedArray.fromAsync(createIterable([1, 2, 3]), arg => arg ** 2);
    }).then(it => {
      assert.arrayEqual(it, [1, 4, 9], 'iterable and mapfn');
      return TypedArray.fromAsync(createIterable([1, 2, 3]), arg => Promise.resolve(arg ** 2));
    }).then(it => {
      assert.arrayEqual(it, [1, 4, 9], 'iterable and async mapfn');
      return TypedArray.fromAsync(createIterable([1]), function (arg, index) {
        assert.same(this, STRICT_THIS, 'this');
        assert.same(arguments.length, 2, 'arguments length');
        assert.same(arg, 1, 'argument');
        assert.same(index, 0, 'index');
      });
    }).then(() => {
      return TypedArray.fromAsync(createIterable([1, 2, 3]));
    }).then(it => {
      assert.arrayEqual(it, [1, 2, 3], 'iterable and without mapfn');
      return TypedArray.fromAsync([1, Promise.resolve(2), 3]);
    }).then(it => {
      assert.arrayEqual(it, [1, 2, 3], 'array');
      return TypedArray.fromAsync('123');
    }).then(it => {
      assert.arrayEqual(it, [1, 2, 3], 'string');
      return TypedArray.fromAsync({ length: 1, 0: 1 });
    }).then(it => {
      assert.arrayEqual(it, [1], 'non-iterable');
      const arrayLike = { 0: 1, 1: 2, length: 2 };
      return TypedArray.fromAsync(arrayLike, (value, index) => {
        if (index === 0) {
          arrayLike.length = 3;
          arrayLike[2] = 3;
        }
        return value;
      });
    }).then(it => {
      assert.arrayEqual(it, [1, 2], 'initial array-like length is preserved');
      const values = [1, 2];
      return TypedArray.fromAsync(createIterable(values), (value, index) => {
        // eslint-disable-next-line unicorn/prefer-promise-try -- defer the mutation to a microtask
        if (index === 0) Promise.resolve().then(() => { values[1] = 3; });
        return value;
      });
    }).then(it => {
      assert.arrayEqual(it, [1, 3], 'awaits the mapper result before reading the next element');
      return TypedArray.fromAsync(createIterable([1]), () => { throw 42; });
    }).then(() => {
      assert.avoid();
    }, error => {
      assert.same(error, 42, 'rejection on a callback error');
      function C() { /* empty */ }
      return TypedArray.fromAsync.call(C, [1], {});
    }).then(() => {
      assert.avoid();
    }, error => {
      assert.true(error instanceof TypeError);
      return TypedArray.fromAsync(undefined, () => { /* empty */ });
    }).then(() => {
      assert.avoid();
    }, error => {
      assert.true(error instanceof TypeError);
      return TypedArray.fromAsync(null, () => { /* empty */ });
    }).then(() => {
      assert.avoid();
    }, error => {
      assert.true(error instanceof TypeError);
      return TypedArray.fromAsync([1], null);
    }).then(() => {
      assert.avoid();
    }, error => {
      assert.true(error instanceof TypeError);
      return TypedArray.fromAsync([1], {});
    }).then(() => {
      assert.avoid();
    }, error => {
      assert.true(error instanceof TypeError);
    });
  });
}
