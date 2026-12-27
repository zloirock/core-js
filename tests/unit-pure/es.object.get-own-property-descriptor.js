import { DESCRIPTORS, GLOBAL, RHINO } from '../helpers/constants.js';

import create from 'core-js-pure/es/object/create';
import getOwnPropertyDescriptor from 'core-js-pure/es/object/get-own-property-descriptor';
import getOwnPropertySymbols from 'core-js-pure/es/object/get-own-property-symbols';

QUnit.test('Object.getOwnPropertyDescriptor', assert => {
  assert.isFunction(getOwnPropertyDescriptor);
  assert.arity(getOwnPropertyDescriptor, 2);
  assert.name(getOwnPropertyDescriptor, 'getOwnPropertyDescriptor');
  assert.deepEqual(getOwnPropertyDescriptor({ q: 42 }, 'q'), {
    writable: true,
    enumerable: true,
    configurable: true,
    value: 42,
  });
  assert.same(getOwnPropertyDescriptor({}, 'toString'), undefined);
  assert.same(getOwnPropertyDescriptor([7], { toString: () => '0' }).value, 7, 'converts array index keys');
  if (RHINO && GLOBAL.Promise) {
    for (const object of [GLOBAL.Promise, GLOBAL.Promise.prototype]) {
      const [key] = getOwnPropertySymbols(object);
      assert.true(getOwnPropertyDescriptor(object, key).configurable, 'internal symbol key');
    }
  }
  const dictionary = create(null);
  assert.same(getOwnPropertyDescriptor(dictionary, 'toString'), undefined);
  assert.false('toString' in dictionary, 'preserves a null prototype');
  const primitives = [42, 'foo', false];
  for (const value of primitives) {
    assert.notThrows(() => getOwnPropertyDescriptor(value), `accept ${ typeof value }`);
  }
  assert.throws(() => getOwnPropertyDescriptor(null), TypeError, 'throws on null');
  assert.throws(() => getOwnPropertyDescriptor(undefined), TypeError, 'throws on undefined');
});

QUnit.test('Object.getOwnPropertyDescriptor.sham flag', assert => {
  assert.same(getOwnPropertyDescriptor.sham, DESCRIPTORS ? undefined : true);
});
