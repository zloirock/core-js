// The class is built under an ancestor from another file, whose constructor can call the static
// method with any argument, so the key is not settled by the visible call. Known boundary: a
// computed key of two names stays native here.
import { Base } from './base.mjs';
class C extends Base {
  static last(c) {
    return [1][c ? 'at' : 'slice'](-1);
  }
}
new C();
export const r = C.last(true);
