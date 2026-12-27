import { restoreProperty } from '../../helpers/restore-property.cjs';
import { PatternBase, handed } from '../helpers/static-method-instance-reader.js';

// a static is written below the first call of a method whose callers the file cannot count: the constructor
// answers from before the write, then from the written function, and an unseen caller's object keeps its own
QUnit.test('mutated-statics: a static written below a call of a method with unseen callers', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  class C extends PatternBase {
    static read({ from }) {
      return from([1]);
    }
  }
  try {
    new C();
    const before = C.read(Array);
    Array.from = () => 'SHIM';
    assert.deepEqual([handed.pop(), before, C.read(Array)], [1, [1], 'SHIM']);
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
