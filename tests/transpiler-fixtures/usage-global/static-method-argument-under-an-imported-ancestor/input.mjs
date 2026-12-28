// The class is built under an ancestor from another file, whose constructor can call the static
// method through the instance with any argument, so the visible call does not settle the receiver.
// The modules of both `Array.from` and `Iterator.from` are added, beside those that naming `Iterator`
// brings.
import { Base } from './base.mjs';
class C extends Base {
  static read(c) {
    return (c ? Array : Iterator).from([1]);
  }
}
new C();
export const list = C.read(true);
