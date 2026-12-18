/* eslint-disable id-match -- unification with global tests */
import { DESCRIPTORS, STRICT_CALL } from '../helpers/constants.js';

import create from 'core-js-pure/es/object/create';
import __defineGetter__ from 'core-js-pure/es/object/define-getter';
import __defineSetter__ from 'core-js-pure/es/object/define-setter';
import keys from 'core-js-pure/es/object/keys';

if (DESCRIPTORS) {
  QUnit.test('Object#__defineSetter__', assert => {
    assert.isFunction(__defineSetter__);
    let object = {};
    assert.same(__defineSetter__(object, 'key', function () {
      this.foo = 43;
    }), undefined, 'void');
    object.key = 44;
    assert.same(object.foo, 43, 'works');
    object = {};
    __defineSetter__(object, 'key', function () {
      this.foo = 43;
    });
    __defineGetter__(object, 'key', () => 42);
    object.key = 44;
    assert.same(object.key, 42, 'works with getter #1');
    assert.same(object.foo, 43, 'works with getter #2');
    const dictionary = create(null);
    __defineSetter__(dictionary, 'key', () => 42);
    assert.false('toString' in dictionary, 'preserves a null prototype');
    const array = [1];
    let conversions = 0;
    const key = {
      toString() {
        conversions++;
        return '0';
      },
    };
    assert.throws(() => __defineSetter__(array, key, null), TypeError);
    assert.same(conversions, 0, 'checks the accessor before converting the key');
    let written;
    __defineSetter__(array, key, value => { written = value; });
    array[0] = 7;
    assert.same(written, 7);
    assert.same(conversions, 1, 'converts the key once');
    assert.deepEqual(keys(array), ['0'], 'replaces the element without duplicating its key');
    if (STRICT_CALL) {
      assert.throws(() => __defineSetter__(null, 1, () => { /* empty */ }), TypeError, 'Throws on null as `this`');
      assert.throws(() => __defineSetter__(undefined, 1, () => { /* empty */ }), TypeError, 'Throws on undefined as `this`');
    }
  });
}
