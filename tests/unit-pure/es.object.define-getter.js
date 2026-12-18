/* eslint-disable id-match -- unification with global tests */
import { DESCRIPTORS, STRICT_CALL } from '../helpers/constants.js';

import create from 'core-js-pure/es/object/create';
import __defineGetter__ from 'core-js-pure/es/object/define-getter';
import __defineSetter__ from 'core-js-pure/es/object/define-setter';
import keys from 'core-js-pure/es/object/keys';

if (DESCRIPTORS) {
  QUnit.test('Object#__defineGetter__', assert => {
    assert.isFunction(__defineGetter__);
    const object = {};
    assert.same(__defineGetter__(object, 'key', () => 42), undefined, 'void');
    assert.same(object.key, 42, 'works');
    __defineSetter__(object, 'key', function () {
      this.foo = 43;
    });
    object.key = 44;
    assert.same(object.key, 42, 'works with setter #1');
    assert.same(object.foo, 43, 'works with setter #2');
    const dictionary = create(null);
    __defineGetter__(dictionary, 'key', () => 42);
    assert.false('toString' in dictionary, 'preserves a null prototype');
    const array = [1];
    let conversions = 0;
    const key = {
      toString() {
        conversions++;
        return '0';
      },
    };
    assert.throws(() => __defineGetter__(array, key, null), TypeError);
    assert.same(conversions, 0, 'checks the accessor before converting the key');
    __defineGetter__(array, key, () => 7);
    assert.same(array[0], 7);
    assert.same(conversions, 1, 'converts the key once');
    assert.deepEqual(keys(array), ['0'], 'replaces the element without duplicating its key');
    if (STRICT_CALL) {
      assert.throws(() => __defineGetter__(null, 1, () => { /* empty */ }), TypeError, 'Throws on null as `this`');
      assert.throws(() => __defineGetter__(undefined, 1, () => { /* empty */ }), TypeError, 'Throws on undefined as `this`');
    }
  });
}
