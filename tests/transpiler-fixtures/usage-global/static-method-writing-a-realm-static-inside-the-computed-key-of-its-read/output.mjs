import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Every caller of `read` is visible and hands it the global object. The key of the read replaces
// `Array.from` on that object before the member is read. This mode does not follow the write: the
// modules of `Array.from` are added.
class C {
  static read(realm) {
    const key = 'Array';
    return realm[realm.Array.from = () => [9], key].from([1]);
  }
}
new C();
export const list = C.read(globalThis);