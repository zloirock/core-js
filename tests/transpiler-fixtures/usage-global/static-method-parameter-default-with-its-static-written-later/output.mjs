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
// The parameter default names `Array`, `Array.from` is written below the first calls, and the
// class has an ancestor from another module. `Array` is the value of a parameter: the modules
// of every `Array` static are added, and the write leaves them in place.
import Base from './base.mjs';
class C extends Base {
  static list({
    from
  } = Array) {
    return from([1]);
  }
}
new C();
export const before = [C.list(Array), C.list()];
Array.from = () => [99];
export const after = [C.list(), C.list(Array)];