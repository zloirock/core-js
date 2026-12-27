// The class is built under an ancestor from another file, whose constructor can call the static
// method through the instance with any argument. The visible call does not settle the receiver:
// the method keeps the `Array.from` helper and the pure `Iterator`.
import { Base } from './base.mjs';
class C extends Base {
  static read(c) {
    return (c ? Array : Iterator).from([1]);
  }
}
new C();
export const list = C.read(true);
