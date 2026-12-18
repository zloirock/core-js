import { DESCRIPTORS, STRICT_CALL } from '../helpers/constants.js';

if (DESCRIPTORS) {
  QUnit.test('Object#__defineSetter__', assert => {
    const { create, keys } = Object;
    const { __defineSetter__ } = Object.prototype;
    assert.isFunction(__defineSetter__);
    assert.arity(__defineSetter__, 2);
    assert.name(__defineSetter__, '__defineSetter__');
    assert.looksNative(__defineSetter__);
    assert.nonEnumerable(Object.prototype, '__defineSetter__');
    let object = {};
    assert.same(object.__defineSetter__('key', function () {
      this.foo = 43;
    }), undefined, 'void');
    object.key = 44;
    assert.same(object.foo, 43, 'works');
    object = {};
    object.__defineSetter__('key', function () {
      this.foo = 43;
    });
    object.__defineGetter__('key', () => 42);
    object.key = 44;
    assert.same(object.key, 42, 'works with getter #1');
    assert.same(object.foo, 43, 'works with getter #2');
    const dictionary = create(null);
    __defineSetter__.call(dictionary, 'key', () => 42);
    assert.false('toString' in dictionary, 'preserves a null prototype');
    const array = [1];
    let conversions = 0;
    const key = {
      toString() {
        conversions++;
        return '0';
      },
    };
    assert.throws(() => __defineSetter__.call(array, key, null), TypeError);
    assert.same(conversions, 0, 'checks the accessor before converting the key');
    let written;
    __defineSetter__.call(array, key, value => { written = value; });
    array[0] = 7;
    assert.same(written, 7);
    assert.same(conversions, 1, 'converts the key once');
    assert.deepEqual(keys(array), ['0'], 'replaces the element without duplicating its key');
    if (STRICT_CALL) {
      assert.throws(() => __defineSetter__.call(null, 1, () => { /* empty */ }), TypeError, 'Throws on null as `this`');
      assert.throws(() => __defineSetter__.call(undefined, 1, () => { /* empty */ }), TypeError, 'Throws on undefined as `this`');
    }
  });
}
