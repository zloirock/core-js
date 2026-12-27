// The class has an ancestor from another module, so its static methods can be called from there
// too. `patch` writes `from` on the constructor its parameter pattern unpacks, and the visible
// call hands it `Array` in an object. The read below takes the `Array.from` helper only until that
// write has run on `Array` itself.
import Base from './base.mjs';
class C extends Base {
  static patch({ target }) {
    target.from = () => [9];
  }
}
new C();
C.patch({ target: Array });
export const list = Array.from([1]);
