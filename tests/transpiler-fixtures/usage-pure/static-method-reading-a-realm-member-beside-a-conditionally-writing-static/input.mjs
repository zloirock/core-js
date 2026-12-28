// The class has an ancestor from another module, so its static methods can be called from there
// too. `patch` may write `from` on the `Array` of the global object it is handed, and `read` reads
// the same member. The read takes the `Array.from` helper while the constructor is `Array` and
// that write has not run on it.
import Base from './base.mjs';
class C extends Base {
  static patch(realm, replace) {
    if (replace) realm.Array.from = () => [9];
  }
  static read(realm) {
    return realm.Array.from([1]);
  }
}
new C();
C.patch(globalThis, false);
export const list = C.read(globalThis);
