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
// The static method of a class with an ancestor from another module reads `from` off a nested
// slot. `Array` reaches it as the nested default and inside an argument: the modules of every
// `Array` static are added.
import Base from './base.mjs';
class C extends Base {
  static list({
    source: {
      from
    } = Array
  }) {
    return from([1]);
  }
}
new C();
export const lists = [C.list({
  source: Array
}), C.list({})];