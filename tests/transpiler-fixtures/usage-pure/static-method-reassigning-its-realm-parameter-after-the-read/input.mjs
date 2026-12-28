// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `read` the global object, and `read` assigns its parameter after
// reading through it. The read takes the `Array.from` helper only when the constructor it finds
// there is `Array`.
import Base from './base.mjs';
class C extends Base {
  static read(realm) {
    const list = realm.Array.from([1]);
    realm = null;
    return list;
  }
}
new C();
export const list = C.read(globalThis);
