import { withIndexSetter } from '../helpers/helpers.js';
import { DESCRIPTORS, TYPED_ARRAYS } from '../helpers/constants.js';

if (DESCRIPTORS) QUnit.test('%TypedArrayPrototype%.toLocaleString', assert => {
  // we can't implement %TypedArrayPrototype% in all engines, so run all tests for each typed array constructor
  for (const { name, TypedArray } of TYPED_ARRAYS) {
    const { toLocaleString } = TypedArray.prototype;
    assert.isFunction(toLocaleString, `${ name }::toLocaleString is function`);
    assert.arity(toLocaleString, 0, `${ name }::toLocaleString arity is 0`);
    assert.name(toLocaleString, 'toLocaleString', `${ name }::toLocaleString name is 'toLocaleString'`);
    assert.looksNative(toLocaleString, `${ name }::toLocaleString looks native`);
    const array = new TypedArray([1, 2, 3]);
    assert.same(array.toLocaleString(), [1, 2, 3].toLocaleString(), 'works');
    const result = withIndexSetter(assert, install => {
      install();
      return array.toLocaleString('en', {});
    });
    assert.same(result, [1, 2, 3].toLocaleString('en', {}), 'with locales and options');
    assert.throws(() => toLocaleString.call([1, 2, 3]), "isn't generic");
  }
});
