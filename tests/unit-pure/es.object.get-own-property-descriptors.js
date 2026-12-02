import { DESCRIPTORS } from '../helpers/constants.js';

import Symbol from 'core-js-pure/es/symbol';
import create from 'core-js-pure/es/object/create';
import getOwnPropertyDescriptors from 'core-js-pure/es/object/get-own-property-descriptors';
import keys from 'core-js-pure/es/object/keys';

QUnit.test('Object.getOwnPropertyDescriptors', assert => {
  assert.isFunction(getOwnPropertyDescriptors);
  assert.name(getOwnPropertyDescriptors, 'getOwnPropertyDescriptors');
  assert.arity(getOwnPropertyDescriptors, 1);
  const object = create({ q: 1 }, { e: { value: 3 } });
  object.w = 2;
  const symbol = Symbol('4');
  object[symbol] = 4;
  const descriptors = getOwnPropertyDescriptors(object);
  assert.same(descriptors.q, undefined);
  assert.deepEqual(descriptors.w, {
    enumerable: true,
    configurable: true,
    writable: true,
    value: 2,
  });
  if (DESCRIPTORS) {
    assert.deepEqual(descriptors.e, {
      enumerable: false,
      configurable: false,
      writable: false,
      value: 3,
    });
  } else {
    assert.deepEqual(descriptors.e, {
      enumerable: true,
      configurable: true,
      writable: true,
      value: 3,
    });
  }
  assert.same(descriptors[symbol].value, 4);

  const orderTarget = create({ q: 1 }, { e: { value: 3 } });
  orderTarget.w = 2;
  assert.deepEqual(keys(getOwnPropertyDescriptors(orderTarget)), ['e', 'w'], 'preserves non-enumerable before enumerable key order');

  const keyOrder = 'qwertyuiopasdfghjklz';
  const ordered = {};
  for (let i = 0; i < keyOrder.length; i++) ordered[keyOrder.charAt(i)] = i;
  assert.same(keys(getOwnPropertyDescriptors(ordered)).join(''), keyOrder, 'preserves key order');
});

QUnit.test('Object.getOwnPropertyDescriptors.sham flag', assert => {
  assert.same(getOwnPropertyDescriptors.sham, DESCRIPTORS ? undefined : true);
});
