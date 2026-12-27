import "core-js/modules/es.array.at";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
// The class is built under an ancestor from another file, whose constructor can call the static
// method with any argument, so the visible call does not settle the key: the modules of both
// `Array.prototype.at` and `Array.prototype.slice` are added.
import { Base } from './base.mjs';
class C extends Base {
  static last(c) {
    return [1][c ? 'at' : 'slice'](-1);
  }
}
new C();
export const r = C.last(true);