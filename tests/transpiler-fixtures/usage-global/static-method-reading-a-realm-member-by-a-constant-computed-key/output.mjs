import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The class has an ancestor from another module, so its static methods can be called from there
// too. The visible call hands `read` the global object, and `read` names `Array` there by a
// constant computed key. The key is known, so the modules of `Array.from` are added.
import Base from './base.mjs';
class C extends Base {
  static read(realm) {
    const key = 'Array';
    return realm[key].from([1]);
  }
}
new C();
export const list = C.read(globalThis);