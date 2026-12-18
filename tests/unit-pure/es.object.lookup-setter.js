/* eslint-disable id-match -- unification with global tests */
import { DESCRIPTORS, GLOBAL, STRICT } from '../helpers/constants.js';

import create from 'core-js-pure/es/object/create';
import __defineSetter__ from 'core-js-pure/es/object/define-setter';
import defineProperty from 'core-js-pure/es/object/define-property';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import __lookupSetter__ from 'core-js-pure/es/object/lookup-setter';
import Symbol from 'core-js-pure/es/symbol';

if (DESCRIPTORS) {
  QUnit.test('Object#__lookupSetter__', assert => {
    assert.isFunction(__lookupSetter__);
    assert.same(__lookupSetter__({}, 'key'), undefined, 'empty object');
    assert.same(__lookupSetter__({ key: 42 }, 'key'), undefined, 'data descriptor');
    const object = {};
    function setter() { /* empty */ }
    __defineSetter__(object, 'key', setter);
    assert.same(__lookupSetter__(object, 'key'), setter, 'own setter');
    assert.same(__lookupSetter__(create(object), 'key'), setter, 'proto setter');
    assert.same(__lookupSetter__(create(object), 'foo'), undefined, 'empty proto');
    const shadow = create(object, { key: { value: 42 } });
    let result;
    defineProperty(Object.prototype, 'set', { value: setter, configurable: true });
    try {
      result = __lookupSetter__(shadow, 'key');
    } finally {
      delete Object.prototype.set;
    }
    assert.same(result, undefined, 'a data property hides the inherited setter');
    const symbol = Symbol('key');
    assert.same(__lookupSetter__({}, symbol), undefined, 'no internal symbol setter');
    defineProperty(object, symbol, { set: setter });
    assert.same(__lookupSetter__(create(object), symbol), setter, 'inherited symbol setter');
    defineProperty(shadow, symbol, { value: 42 });
    assert.same(__lookupSetter__(shadow, symbol), undefined, 'a data property hides the symbol setter');
    const all = GLOBAL.document?.all;
    if (all !== undefined && all !== null && !all) {
      const proto = getOwnPropertyDescriptor(Object.prototype, '__proto__');
      if (proto?.set) assert.same(__lookupSetter__(create(all), '__proto__'), proto.set, 'looks past document.all');
    }
    if (STRICT) {
      assert.throws(() => __lookupSetter__(null, 1, () => { /* empty */ }), TypeError, 'Throws on null as `this`');
      assert.throws(() => __lookupSetter__(undefined, 1, () => { /* empty */ }), TypeError, 'Throws on undefined as `this`');
    }
  });
}
