// `Array.from` is written below the first call, and the class has an ancestor from another
// module. The parameter keeps the argument: the helper serves it only while the argument is
// `Array` itself and `from` is not yet written.
import Base from './base.mjs';
class C extends Base {
  static list({ from }) {
    return from([1]);
  }
}
new C();
export const before = C.list(Array);
Array.from = () => [99];
export const after = C.list(Array);
