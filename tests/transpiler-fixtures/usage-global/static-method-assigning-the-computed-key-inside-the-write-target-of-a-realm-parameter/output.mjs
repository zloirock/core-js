import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// The class has an ancestor from another module, so its static methods can be called from there
// too. `read` is handed the global object, and the computed key is assigned inside the write
// target and again inside the read. This mode does not follow the write: the modules of
// `Array.from` are added.
import Base from './base.mjs';
class C extends Base {
  static read(realm) {
    let key;
    realm[key = 'Array', key].from = () => [9];
    return realm[key = 'Array', key].from([1]);
  }
}
new C();
export const list = C.read(globalThis);