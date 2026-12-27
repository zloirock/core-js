import { restoreProperty } from '../../helpers/restore-property.cjs';
import { ReplacingBase } from '../helpers/static-method-instance-reader.js';

// a static method whose callers the file cannot count is handed the constructor through an alias twice, and the static it
// reads is replaced between the calls: the first read answers as the engine would, the second with the written function
QUnit.test('mutated-statics: a static method with unseen callers reads an aliased constructor before and after a write', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  const Ctor = Array;
  class C extends ReplacingBase {
    static list(source) {
      return source.from([1]);
    }
  }
  new C();
  try {
    assert.deepEqual(C.list(Ctor), [1]);
    Array.from = () => 'SHIM';
    assert.same(C.list(Ctor), 'SHIM');
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
