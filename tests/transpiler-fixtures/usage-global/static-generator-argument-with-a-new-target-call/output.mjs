import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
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
import "core-js/modules/web.dom-collections.iterator";
// The constructor makes an optional call through `new.target` of a static the class does not define.
// `Array` reaches the generator method as an argument: the modules of every `Array` static are added,
// with the iteration modules the generator and the spread need.
class C {
  constructor() {
    new.target.count?.();
  }
  static *list({
    from
  }) {
    yield from([1]);
  }
}
new C();
export const lists = [...C.list(Array)];