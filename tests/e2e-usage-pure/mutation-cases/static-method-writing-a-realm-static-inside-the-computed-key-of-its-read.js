import { restoreProperty } from '../../helpers/restore-property.cjs';

// a static method all of whose callers are visible is handed the global object and replaces a static on it inside the
// computed key of the read that follows: the read answers with the written function
QUnit.test('mutated-statics: a static method writes a realm static inside the computed key of its read', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  class C {
    static list(realm) {
      const key = 'Array';
      return realm[(realm.Array.from = () => 'SHIM', key)].from([1]);
    }
  }
  new C();
  try {
    assert.same(C.list(globalThis), 'SHIM');
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});
