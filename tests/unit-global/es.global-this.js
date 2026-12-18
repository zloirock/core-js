import { DESCRIPTORS, GLOBAL, IE8_WINDOW_WRAPPER, NODE_CHAKRACORE_GLOBAL_WRAPPER } from '../helpers/constants.js';

QUnit.test('globalThis', assert => {
  assert.same(globalThis, Object(globalThis), 'is object');
  assert.same(globalThis.Math, Math, 'contains globals');
  if (IE8_WINDOW_WRAPPER) {
    const isWindow = globalThis === GLOBAL || globalThis === GLOBAL.document.parentWindow;
    assert.true(isWindow, 'is the global object or its IE8 wrapper');
    assert.same(globalThis, GLOBAL.globalThis, 'the global binding matches the property');
  } else if (!NODE_CHAKRACORE_GLOBAL_WRAPPER) assert.same(globalThis, GLOBAL, 'is the global object');
  if (DESCRIPTORS) {
    const descriptor = Object.getOwnPropertyDescriptor(GLOBAL, 'globalThis');
    if (!NODE_CHAKRACORE_GLOBAL_WRAPPER) assert.same(descriptor.value, GLOBAL, 'a data property');
    assert.true(descriptor.writable, 'writable');
    assert.false(descriptor.enumerable, 'non-enumerable');
    assert.true(descriptor.configurable, 'configurable');
  }
});
