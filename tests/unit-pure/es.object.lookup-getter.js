/* eslint-disable id-match -- unification with global tests */
import { DESCRIPTORS, GLOBAL, STRICT } from '../helpers/constants.js';

import create from 'core-js-pure/es/object/create';
import __defineGetter__ from 'core-js-pure/es/object/define-getter';
import defineProperty from 'core-js-pure/es/object/define-property';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import __lookupGetter__ from 'core-js-pure/es/object/lookup-getter';

if (DESCRIPTORS) {
  QUnit.test('Object#__lookupGetter__', assert => {
    assert.isFunction(__lookupGetter__);
    assert.same(__lookupGetter__({}, 'key'), undefined, 'empty object');
    assert.same(__lookupGetter__({ key: 42 }, 'key'), undefined, 'data descriptor');
    const object = {};
    function getter() { /* empty */ }
    __defineGetter__(object, 'key', getter);
    assert.same(__lookupGetter__(object, 'key'), getter, 'own getter');
    assert.same(__lookupGetter__(create(object), 'key'), getter, 'proto getter');
    assert.same(__lookupGetter__(create(object), 'foo'), undefined, 'empty proto');
    const shadow = create(object, { key: { value: 42 } });
    let result;
    defineProperty(Object.prototype, 'get', { value: getter, configurable: true });
    try {
      result = __lookupGetter__(shadow, 'key');
    } finally {
      delete Object.prototype.get;
    }
    assert.same(result, undefined, 'a data property hides the inherited getter');
    const all = GLOBAL.document?.all;
    if (all !== undefined && all !== null && !all) {
      const proto = getOwnPropertyDescriptor(Object.prototype, '__proto__');
      if (proto?.get) assert.same(__lookupGetter__(create(all), '__proto__'), proto.get, 'looks past document.all');
    }
    if (STRICT) {
      assert.throws(() => __lookupGetter__(null, 1, () => { /* empty */ }), TypeError, 'Throws on null as `this`');
      assert.throws(() => __lookupGetter__(undefined, 1, () => { /* empty */ }), TypeError, 'Throws on undefined as `this`');
    }
  });
}
