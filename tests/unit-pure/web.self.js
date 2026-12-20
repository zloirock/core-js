import { GLOBAL, NODE_CHAKRACORE_GLOBAL_WRAPPER } from '../helpers/constants.js';

import self from 'core-js-pure/stable/self';

QUnit.test('self', assert => {
  assert.same(self, Object(self), 'is object');
  assert.same(self.Math, Math, 'contains globals');
  assert.same(self, NODE_CHAKRACORE_GLOBAL_WRAPPER ? GLOBAL.global : GLOBAL, 'is the global object');
});
