import { restoreProperty } from '../../helpers/restore-property.cjs';
import { ReplacingBase } from '../helpers/static-method-instance-reader.js';

// a static method whose callers the file cannot count is handed the global object and assigns the computed key inside
// the target of its write and again inside the read: the read answers with the written function
QUnit.test('mutated-statics: a static method with unseen callers assigns the key inside the write target of a realm parameter', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  class C extends ReplacingBase {
    static list(realm) {
      let key;
      realm[key = 'Array', key].from = () => 'SHIM';
      return realm[(key = 'Array', key)].from([1]);
    }
  }
  new C();
  try {
    assert.same(C.list(globalThis), 'SHIM');
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
