import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The constructor calls `helper` through `new.target`, and `read` is installed on the class by an
// assignment. Construction reaches `helper` alone. The visible call hands `Array` to `read`: only
// the modules of `Array.from` are added.
class C {
  constructor() {
    new.target.helper();
  }
  static helper() {}
}
C.read = function (source) {
  return source.from([1]);
};
new C();
export const list = C.read(Array);