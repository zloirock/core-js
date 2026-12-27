// The class has an ancestor from another module, so its static method can be called from
// there too, and the method writes `from` on the constructor it is handed. The visible call hands
// it `Array`. The argument hands `Array` over: the modules of every `Array` static are added.
import Base from './base.mjs';
class C extends Base {
  static patch(target) {
    target.from = () => [9];
  }
}
new C();
C.patch(Array);
export const list = Array.from([1]);
