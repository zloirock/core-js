import { restoreProperty } from '../../helpers/restore-property.cjs';
import { ReplacingBase } from '../helpers/static-method-instance-reader.js';

// a static method whose callers the file cannot count writes a static through the global object it is handed and reads
// it back, both through a constant computed key: the read answers with the written function
QUnit.test('mutated-statics: a static method with unseen callers writes and reads a realm member by a constant key', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  class C extends ReplacingBase {
    static list(realm) {
      const key = 'Array';
      realm[key].from = () => 'SHIM';
      return realm[key].from([1]);
    }
  }
  new C();
  try {
    assert.same(C.list(globalThis), 'SHIM');
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
