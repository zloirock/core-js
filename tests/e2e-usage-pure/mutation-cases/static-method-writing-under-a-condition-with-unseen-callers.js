import { restoreProperty } from '../../helpers/restore-property.cjs';
import { ReplacingBase } from '../helpers/static-method-instance-reader.js';

// a static method whose callers the file cannot count may write a static of its argument and then reads it:
// the read takes the helper while that write has not run. The write never runs here, so nothing is restored
QUnit.test('mutated-statics: a static method with unseen callers reads the static it may write', assert => {
  class C extends ReplacingBase {
    static patch(target, replace) {
      if (replace) target.from = () => 'SHIM';
      return target.from([1]);
    }
  }
  new C();
  assert.deepEqual(C.patch(Array, false), [1]);
});

QUnit.test('mutated-statics: only a deletion on the supplied constructor disables its static', assert => {
  function pick() { return Array; }
  class C extends ReplacingBase {
    static remove(target, drop) {
      return drop ? delete target.from : false;
    }
  }
  new C();
  const other = { from: () => [9] };
  assert.same(C.remove(pick(), false), false);
  assert.same(C.remove(other, true), true);
  assert.same(other.from, undefined);
  assert.deepEqual(Array.from([1]), [1]);
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  try {
    assert.same(C.remove(pick(), true), true);
    // a standalone POST pass sees the class lowered to a function, whose static it does not follow to the deletion
    if (typeof E2E_DETECT_LOWERED === 'undefined') assert.same(Array.from, undefined);
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
