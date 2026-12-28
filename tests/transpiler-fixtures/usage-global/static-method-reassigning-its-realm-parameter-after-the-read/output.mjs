import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `read` the global object, and `read` assigns its parameter after
// reading through it. The assignment comes after the read, which still goes through the handed
// realm: the modules of `Array.from` are added.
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