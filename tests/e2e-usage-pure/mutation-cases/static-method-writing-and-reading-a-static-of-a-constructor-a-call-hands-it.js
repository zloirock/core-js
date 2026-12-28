import { restoreProperty } from '../../helpers/restore-property.cjs';
import { ReplacingBase } from '../helpers/static-method-instance-reader.js';

// a static method whose callers the file cannot count is handed the constructor a function returns, replaces a static
// on it and reads the static back: the read answers with the written function
QUnit.test('mutated-statics: a static method with unseen callers writes and reads a static of the constructor a call hands it', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  function choose() {
    return Array;
  }
  class C extends ReplacingBase {
    static list(source) {
      source.from = () => 'SHIM';
      return source.from([1]);
    }
  }
  new C();
  try {
    assert.same(C.list(choose()), 'SHIM');
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
