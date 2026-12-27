import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The constructor calls the static method `helper` through `new.target`. Only `helper` is
// reached that way, so `read` keeps its one visible call and its parameter is `Array`:
// the modules of `Array.from` are added.
class C {
  constructor() {
    new.target.helper();
  }
  static helper() {}
  static read(source) {
    return source.from([1]);
  }
}
new C();
export const list = C.read(Array);