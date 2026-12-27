// The class has an ancestor from another module, so its static methods can be called from there
// too. `read` is handed the global object, and the computed key is assigned inside the write
// target and again inside the read. The write records that it ran on `Array`, and the read takes
// the `Array.from` helper only while it has not.
import Base from './base.mjs';
class C extends Base {
  static read(realm) {
    let key;
    realm[key = 'Array', key].from = () => [9];
    return realm[(key = 'Array', key)].from([1]);
  }
}
new C();
export const list = C.read(globalThis);
