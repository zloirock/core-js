import { DESCRIPTORS, TYPED_ARRAYS } from '../helpers/constants.js';

if (DESCRIPTORS) QUnit.test('%TypedArrayPrototype%.some', assert => {
  // we can't implement %TypedArrayPrototype% in all engines, so run all tests for each typed array constructor
  for (const { name, TypedArray } of TYPED_ARRAYS) {
    const { some } = TypedArray.prototype;
    assert.isFunction(some, `${ name }::some is function`);
    assert.arity(some, 1, `${ name }::some arity is 1`);
    assert.name(some, 'some', `${ name }::some name is 'some'`);
    assert.looksNative(some, `${ name }::some looks native`);
    const array = new TypedArray([1]);
    const context = {};
    array.some(function (value, key, that) {
      assert.same(arguments.length, 3, 'correct number of callback arguments');
      assert.same(value, 1, 'correct value in callback');
      assert.same(key, 0, 'correct index in callback');
      assert.same(that, array, 'correct link to array in callback');
      assert.same(this, context, 'correct callback context');
    }, context);
    let count = 0;
    assert.true(new TypedArray([1, 2, 3]).some(() => ++count === 1));
    assert.same(count, 1, `${ name }::some stops after the first true result`);
    assert.true(new TypedArray([1, 2, 3]).some(it => typeof it == 'number'));
    assert.true(new TypedArray([1, 2, 3]).some(it => it < 3));
    assert.false(new TypedArray([1, 2, 3]).some(it => it < 0));
    assert.false(new TypedArray([1, 2, 3]).some(it => typeof it == 'string'));
    assert.true(new TypedArray([1, 2, 3]).some(function () {
      return +this === 1;
    }, 1));
    let values = '';
    let keys = '';
    new TypedArray([1, 2, 3]).some((value, key) => {
      values += value;
      keys += key;
    });
    assert.same(values, '123');
    assert.same(keys, '012');
    assert.throws(() => some.call([0], () => { /* empty */ }), "isn't generic");
  }
});
