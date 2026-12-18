import { DESCRIPTORS, GLOBAL, STRICT } from '../helpers/constants.js';

if (DESCRIPTORS) {
  QUnit.test('Object#__lookupSetter__', assert => {
    const { __lookupSetter__ } = Object.prototype;
    const { create, defineProperty, getOwnPropertyDescriptor } = Object;
    assert.isFunction(__lookupSetter__);
    assert.arity(__lookupSetter__, 1);
    assert.name(__lookupSetter__, '__lookupSetter__');
    assert.looksNative(__lookupSetter__);
    assert.nonEnumerable(Object.prototype, '__lookupSetter__');
    assert.same({}.__lookupSetter__('key'), undefined, 'empty object');
    assert.same({ key: 42 }.__lookupSetter__('key'), undefined, 'data descriptor');
    const object = {};
    function setter() { /* empty */ }
    object.__defineSetter__('key', setter);
    assert.same(object.__lookupSetter__('key'), setter, 'own setter');
    assert.same(create(object).__lookupSetter__('key'), setter, 'proto setter');
    assert.same(create(object).__lookupSetter__('foo'), undefined, 'empty proto');
    const shadow = create(object, { key: { value: 42 } });
    let result;
    defineProperty(Object.prototype, 'set', { value: setter, configurable: true });
    try {
      result = __lookupSetter__.call(shadow, 'key');
    } finally {
      delete Object.prototype.set;
    }
    assert.same(result, undefined, 'a data property hides the inherited setter');
    if (Symbol.sham) {
      const symbol = Symbol('key');
      const getter = assert.avoid;
      assert.same({}.__lookupSetter__(symbol), undefined, 'no internal symbol setter');
      assert.same(getOwnPropertyDescriptor(Object.prototype, symbol), undefined, 'no internal symbol descriptor');
      defineProperty(object, symbol, { set: setter });
      assert.same(create(object).__lookupSetter__(symbol), setter, 'inherited symbol setter');
      defineProperty(shadow, symbol, { value: 42 });
      assert.same(shadow.__lookupSetter__(symbol), undefined, 'a data property hides the symbol setter');
      let getterDescriptor, getterSetter, descriptor;
      try {
        Object.prototype.__defineGetter__(symbol, getter);
        getterDescriptor = getOwnPropertyDescriptor(Object.prototype, symbol);
        getterSetter = {}.__lookupSetter__(symbol);
        Object.prototype.__defineSetter__(symbol, setter);
        result = {}.__lookupSetter__(symbol);
        descriptor = getOwnPropertyDescriptor(Object.prototype, symbol);
      } finally {
        delete Object.prototype[symbol];
      }
      assert.same(getterDescriptor?.get, getter, 'the descriptor keeps the user-defined getter');
      assert.same(getterDescriptor?.set, undefined, 'the descriptor hides the internal setter');
      assert.same(getterSetter, undefined, 'no internal setter behind a user-defined getter');
      assert.same(result, setter, 'a symbol setter defined on Object.prototype');
      assert.same(descriptor?.set, setter, 'the descriptor keeps the user-defined setter');
    }
    const all = GLOBAL.document?.all;
    if (all !== undefined && all !== null && !all) {
      const proto = getOwnPropertyDescriptor(Object.prototype, '__proto__');
      if (proto?.set) assert.same(__lookupSetter__.call(create(all), '__proto__'), proto.set, 'looks past document.all');
    }
    if (STRICT) {
      assert.throws(() => __lookupSetter__.call(null, 1, () => { /* empty */ }), TypeError, 'Throws on null as `this`');
      assert.throws(() => __lookupSetter__.call(undefined, 1, () => { /* empty */ }), TypeError, 'Throws on undefined as `this`');
    }
  });
}
