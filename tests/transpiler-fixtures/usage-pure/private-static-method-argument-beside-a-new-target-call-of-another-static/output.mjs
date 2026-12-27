import _Array$from from "@core-js/pure/actual/array/from";
// The constructor calls `helper` through `new.target`. That name cannot reach the private `#read`,
// so its only caller stays the visible one. Its argument is `Array`: the read inside takes the
// `Array.from` helper directly.
class C {
  constructor() {
    new.target.helper();
  }
  static helper() {}
  static #read(source) {
    return _Array$from([1]);
  }
  static run() {
    return C.#read(Array);
  }
}
new C();
export const list = C.run();