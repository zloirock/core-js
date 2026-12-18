import { DESCRIPTORS, STRICT_CALL } from '../helpers/constants.js';

if (DESCRIPTORS) {
  QUnit.test('Object#__defineGetter__', assert => {
    const { create, keys } = Object;
    const { __defineGetter__ } = Object.prototype;
    assert.isFunction(__defineGetter__);
    assert.arity(__defineGetter__, 2);
    assert.name(__defineGetter__, '__defineGetter__');
    assert.looksNative(__defineGetter__);
    assert.nonEnumerable(Object.prototype, '__defineGetter__');
    const object = {};
    assert.same(object.__defineGetter__('key', () => 42), undefined, 'void');
    assert.same(object.key, 42, 'works');
    object.__defineSetter__('key', function () {
      this.foo = 43;
    });
    object.key = 44;
    assert.same(object.key, 42, 'works with setter #1');
    assert.same(object.foo, 43, 'works with setter #2');
    const dictionary = create(null);
    __defineGetter__.call(dictionary, 'key', () => 42);
    assert.false('toString' in dictionary, 'preserves a null prototype');
    const array = [1];
    let conversions = 0;
    const key = {
      toString() {
        conversions++;
        return '0';
      },
    };
    assert.throws(() => __defineGetter__.call(array, key, null), TypeError);
    assert.same(conversions, 0, 'checks the accessor before converting the key');
    __defineGetter__.call(array, key, () => 7);
    assert.same(array[0], 7);
    assert.same(conversions, 1, 'converts the key once');
    assert.deepEqual(keys(array), ['0'], 'replaces the element without duplicating its key');
    if (STRICT_CALL) {
      assert.throws(() => __defineGetter__.call(null, 1, () => { /* empty */ }), TypeError, 'Throws on null as `this`');
      assert.throws(() => __defineGetter__.call(undefined, 1, () => { /* empty */ }), TypeError, 'Throws on undefined as `this`');
    }
  });
}
