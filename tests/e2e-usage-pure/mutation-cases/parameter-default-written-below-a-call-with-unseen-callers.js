import { restoreProperty } from '../../helpers/restore-property.cjs';
import { PatternBase, handed } from '../helpers/static-method-instance-reader.js';

// a parameter default names the constructor whose static is written below the first calls of a method whose callers
// the file cannot count: the default and the argument answer from before the write, then from the written function
QUnit.test('mutated-statics: a static named by a parameter default is written below calls with unseen callers', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  class C extends PatternBase {
    static read({ from } = Array) {
      return from([1]);
    }
  }
  try {
    new C();
    const before = [C.read(Array), C.read()];
    Array.from = () => 'SHIM';
    assert.deepEqual([handed.pop(), before, C.read(), C.read(Array)], [1, [[1], [1]], 'SHIM', 'SHIM']);
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
