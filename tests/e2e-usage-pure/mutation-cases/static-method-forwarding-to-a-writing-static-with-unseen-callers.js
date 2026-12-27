import { restoreProperty } from '../../helpers/restore-property.cjs';
import { ReplacingBase } from '../helpers/static-method-instance-reader.js';

// a static method whose callers the file cannot count hands its argument to another static of the class, which
// writes a static of it: the read below the visible call answers with the written function
QUnit.test('mutated-statics: a static method with unseen callers forwards its argument to a writing static', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  class C extends ReplacingBase {
    static inner(target) {
      target.from = () => 'SHIM';
    }
    static patch(target) {
      C.inner(target);
    }
  }
  // the write runs above the guard: a call under one already counts as a possible write
  const before = Array.from([1]);
  new C();
  C.patch(Array);
  try {
    assert.deepEqual(before, [1]);
    // a pass that sees only the lowered class does not follow a write through its method's parameter
    if (typeof E2E_DETECT_LOWERED === 'undefined') assert.same(Array.from([1]), 'SHIM');
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
