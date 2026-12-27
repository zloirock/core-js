import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The constructor calls `helper` through `new.target`, which cannot reach the static field
// `patch`. Its function stands in parentheses and writes `from` on its argument, and the only call
// hands it `Array`. The read below names `Array.from`: its modules are added.
class C {
  constructor() {
    new.target.helper();
  }
  static helper() {}
  static patch = target => {
    target.from = () => [9];
  };
}
new C();
C.patch(Array);
export const list = Array.from([1]);