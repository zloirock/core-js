import _globalThis from "@core-js/pure/actual/global-this";
// Every caller of `read` is visible and hands it the global object. The key of the read replaces
// `Array.from` on that object before the member is read. The method stores through its parameter,
// so the read by a computed key is left as written and finds the function the key has just
// installed.
class C {
  static read(realm) {
    const key = 'Array';
    return realm[realm.Array.from = () => [9], key].from([1]);
  }
}
new C();
export const list = C.read(_globalThis);