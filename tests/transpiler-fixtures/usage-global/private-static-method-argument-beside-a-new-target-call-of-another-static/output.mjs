import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The constructor calls `helper` through `new.target`. That name cannot reach the private `#read`,
// so its only caller stays the visible one. Its argument is `Array`: only the modules of
// `Array.from` are added.
class C {
  constructor() {
    new.target.helper();
  }
  static helper() {}
  static #read(source) {
    return source.from([1]);
  }
  static run() {
    return C.#read(Array);
  }
}
new C();
export const list = C.run();