// The visible calls pass `Array` and `Object`, and `Object` has no `from`. The class has an
// ancestor from another module, and both constructors are handed over as arguments: the
// modules of every `Array` and `Object` static are added.
import Base from './base.mjs';
class C extends Base {
  static list({ from }) {
    return from ? from([1]) : [];
  }
}
new C();
export const lists = [C.list(Array), C.list(Object)];
