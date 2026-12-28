import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The class has an ancestor from another module, so its static methods can be called from there
// too. One visible call hands `read` the constructor under a suppression directive, the other
// hands an object of its own. The directive keeps its own line from adding every `Array` static,
// but the read inside the method is not suppressed and still gets `Array` from that call: the
// modules of `Array.from` alone are added.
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