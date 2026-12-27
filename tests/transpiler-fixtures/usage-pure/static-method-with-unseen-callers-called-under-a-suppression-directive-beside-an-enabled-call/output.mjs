// The class has an ancestor from another module, so its static methods can be called from there
// too. One visible call hands `read` the constructor under a suppression directive, the other
// hands an object of its own. A suppressed call hands nothing to the reads of the method: the read
// stays as written, no helper is imported, and that call needs a native `Array.from`.
import Base from './base.mjs';
class C extends Base {
  static read(source) {
    return source.from([1]);
  }
}
new C();
// core-js-disable-next-line
export const native = C.read(Array);
export const own = C.read({
  from: () => [0]
});