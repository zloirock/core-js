import { DESCRIPTORS, TYPED_ARRAYS } from '../helpers/constants.js';

if (DESCRIPTORS) QUnit.test('%TypedArrayPrototype%.every', assert => {
  // we can't implement %TypedArrayPrototype% in all engines, so run all tests for each typed array constructor
  for (const { name, TypedArray } of TYPED_ARRAYS) {
    const { every } = TypedArray.prototype;
    assert.isFunction(every, `${ name }::every is function`);
    assert.arity(every, 1, `${ name }::every arity is 1`);
    assert.name(every, 'every', `${ name }::every name is 'every'`);
    assert.looksNative(every, `${ name }::every looks native`);
    const array = new TypedArray([1]);
    const context = {};
    array.every(function (value, key, that) {
      assert.same(arguments.length, 3, 'correct number of callback arguments');
      assert.same(value, 1, 'correct value in callback');
      assert.same(key, 0, 'correct index in callback');
      assert.same(that, array, 'correct link to array in callback');
      assert.same(this, context, 'correct callback context');
    }, context);
    let count = 0;
    assert.false(new TypedArray([1, 2, 3]).every(() => ++count !== 1));
    assert.same(count, 1, `${ name }::every stops after the first false result`);
    assert.true(new TypedArray([1, 2, 3]).every(it => typeof it == 'number'));
    assert.true(new TypedArray([1, 2, 3]).every(it => it < 4));
    assert.false(new TypedArray([1, 2, 3]).every(it => it < 3));
    assert.false(new TypedArray([1, 2, 3]).every(it => typeof it == 'string'));
    assert.true(new TypedArray([1, 2, 3]).every(function () {
      return +this === 1;
    }, 1));
    let values = '';
    let keys = '';
    new TypedArray([1, 2, 3]).every((value, key) => {
      values += value;
      keys += key;
      return true;
    });
    assert.same(values, '123');
    assert.same(keys, '012');
    assert.throws(() => every.call([0], () => { /* empty */ }), "isn't generic");
  }
});
