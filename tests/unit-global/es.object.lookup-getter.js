import { DESCRIPTORS, GLOBAL, STRICT } from '../helpers/constants.js';

if (DESCRIPTORS) {
  QUnit.test('Object#__lookupGetter__', assert => {
    const { __lookupGetter__ } = Object.prototype;
    const { create, defineProperty, getOwnPropertyDescriptor } = Object;
    assert.isFunction(__lookupGetter__);
    assert.arity(__lookupGetter__, 1);
    assert.name(__lookupGetter__, '__lookupGetter__');
    assert.looksNative(__lookupGetter__);
    assert.nonEnumerable(Object.prototype, '__lookupGetter__');
    assert.same({}.__lookupGetter__('key'), undefined, 'empty object');
    assert.same({ key: 42 }.__lookupGetter__('key'), undefined, 'data descriptor');
    const object = {};
    function getter() { /* empty */ }
    object.__defineGetter__('key', getter);
    assert.same(object.__lookupGetter__('key'), getter, 'own getter');
    assert.same(create(object).__lookupGetter__('key'), getter, 'proto getter');
    assert.same(create(object).__lookupGetter__('foo'), undefined, 'empty proto');
    const shadow = create(object, { key: { value: 42 } });
    let result;
    defineProperty(Object.prototype, 'get', { value: getter, configurable: true });
    try {
      result = __lookupGetter__.call(shadow, 'key');
    } finally {
      delete Object.prototype.get;
    }
    assert.same(result, undefined, 'a data property hides the inherited getter');
    const all = GLOBAL.document?.all;
    if (all !== undefined && all !== null && !all) {
      const proto = getOwnPropertyDescriptor(Object.prototype, '__proto__');
      if (proto?.get) assert.same(__lookupGetter__.call(create(all), '__proto__'), proto.get, 'looks past document.all');
    }
    if (STRICT) {
      assert.throws(() => __lookupGetter__.call(null, 1, () => { /* empty */ }), TypeError, 'Throws on null as `this`');
      assert.throws(() => __lookupGetter__.call(undefined, 1, () => { /* empty */ }), TypeError, 'Throws on undefined as `this`');
    }
  });
}
