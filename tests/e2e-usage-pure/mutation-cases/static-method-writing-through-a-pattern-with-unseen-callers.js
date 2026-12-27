import { restoreProperty } from '../../helpers/restore-property.cjs';
import { ReplacingBase } from '../helpers/static-method-instance-reader.js';

// a static method whose callers the file cannot count writes a static of the constructor its parameter pattern
// unpacks: the read below the visible call answers with the written function
QUnit.test('mutated-statics: a static method with unseen callers writes through a parameter pattern', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  class C extends ReplacingBase {
    static patch({ target }) {
      target.from = () => 'SHIM';
    }
  }
  // the write runs above the guard: a call under one already counts as a possible write
  const before = Array.from([1]);
  new C();
  C.patch({ target: Array });
  try {
    assert.deepEqual(before, [1]);
    // a pass that sees only the lowered class does not follow a write through its method's parameter
    if (typeof E2E_DETECT_LOWERED === 'undefined') assert.same(Array.from([1]), 'SHIM');
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
