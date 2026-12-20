import { GLOBAL, NODE_CHAKRACORE_GLOBAL_WRAPPER } from '../helpers/constants.js';

import globalThis from 'core-js-pure/es/global-this';

QUnit.test('globalThis', assert => {
  assert.same(globalThis, Object(globalThis), 'is object');
  assert.same(globalThis.Math, Math, 'contains globals');
  assert.same(globalThis, NODE_CHAKRACORE_GLOBAL_WRAPPER ? GLOBAL.global : GLOBAL, 'is the global object');
});
