import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The constructor calls `helper` through `new.target`, and the subclass inherits that method from
// the same class, so construction reaches no other static and the visible call stays the only
// caller of `read`. Its argument is `Array`: only the modules of `Array.from` are added.
class Base {
  constructor() {
    new.target.helper();
  }
  static helper() {}
  static read(source) {
    return source.from([1]);
  }
}
class C extends Base {}
new C();
export const list = C.read(Array);