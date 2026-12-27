import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The class has an ancestor from another module, so its static methods can be called from there
// too. `patch` may write `from` on the `Array` of the global object it is handed, and `read` reads
// the same member. The read still needs `Array.from` where the engine lacks it: its modules are
// added.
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