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
// A getter returns the instance and its value goes to an imported function, which can replace
// the static method. `Array` is handed to the method as an argument: the modules of every
// `Array` static are added.
import { install } from './install.mjs';
class C {
  get self() {
    return this;
  }
  static list({
    from
  }, items = from([1])) {
    return items;
  }
}
install(new C().self);
export const list = C.list(Array);