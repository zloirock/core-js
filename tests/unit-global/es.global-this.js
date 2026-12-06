import { DESCRIPTORS, GLOBAL, NODE_CHAKRACORE_GLOBAL_WRAPPER } from '../helpers/constants.js';

QUnit.test('globalThis', assert => {
  assert.same(globalThis, Object(globalThis), 'is object');
  assert.same(globalThis.Math, Math, 'contains globals');
  if (!NODE_CHAKRACORE_GLOBAL_WRAPPER) assert.same(globalThis, GLOBAL, 'is the global object');
  if (DESCRIPTORS) {
    const descriptor = Object.getOwnPropertyDescriptor(GLOBAL, 'globalThis');
    if (!NODE_CHAKRACORE_GLOBAL_WRAPPER) assert.same(descriptor.value, GLOBAL, 'a data property');
    assert.true(descriptor.writable, 'writable');
    assert.false(descriptor.enumerable, 'non-enumerable');
    assert.true(descriptor.configurable, 'configurable');
  }
});
