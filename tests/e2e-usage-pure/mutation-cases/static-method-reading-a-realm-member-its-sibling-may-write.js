import { ReplacingBase } from '../helpers/static-method-instance-reader.js';

// a static method whose callers the file cannot count may write a static through the global object it is handed, and its
// sibling reads the same member: the read keeps the helper while that write has not run. It never runs here, so nothing is restored
QUnit.test('mutated-statics: a static method with unseen callers reads a realm member its sibling may write', assert => {
  class C extends ReplacingBase {
    static patch(realm, replace) {
      if (replace) realm.Array.from = () => 'SHIM';
    }
    static list(realm) {
      return realm.Array.from([1]);
    }
  }
  new C();
  C.patch(globalThis, false);
  assert.deepEqual(C.list(globalThis), [1]);
});
