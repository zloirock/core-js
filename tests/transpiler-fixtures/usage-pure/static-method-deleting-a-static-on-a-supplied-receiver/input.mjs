// The class has an ancestor from another module, so its static methods can be called from there
// too. The call passing `Array` skips the deletion, and the other call deletes the same key from an
// object of its own. Only a deletion that runs on `Array` is recorded, and neither visible call does
// that: the last read takes the `Array.from` helper unless the ancestor deleted the method first.
import Base from './base.mjs';
function pick() {
  return Array;
}
class C extends Base {
  static remove(target, drop) {
    return drop ? delete target.from : false;
  }
}
new C();
C.remove(pick(), false);
C.remove({ from: () => [9] }, true);
export const list = Array.from([1]);
