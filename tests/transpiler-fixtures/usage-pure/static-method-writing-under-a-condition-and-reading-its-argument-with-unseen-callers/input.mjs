// The class has an ancestor from another module, so its static methods can be called from there
// too. `patch` may write `from` on its argument and then reads it. The read takes the `Array.from`
// helper while the argument is `Array` and that write has not run on it.
import Base from './base.mjs';
class C extends Base {
  static patch(target, replace) {
    if (replace) target.from = () => [9];
    return target.from([1]);
  }
}
new C();
export const list = C.patch(Array, false);
