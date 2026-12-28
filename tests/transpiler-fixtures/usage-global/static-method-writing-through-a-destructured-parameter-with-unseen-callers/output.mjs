import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from-async";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// The class has an ancestor from another module, so its static methods can be called from there
// too. `patch` writes `from` on the constructor its parameter pattern unpacks, and the visible
// call hands it `Array` in an object. The argument hands `Array` over: the modules of every
// `Array` static are added.
import Base from './base.mjs';
class C extends Base {
  static patch({
    target
  }) {
    target.from = () => [9];
  }
}
new C();
C.patch({
  target: Array
});
export const list = Array.from([1]);