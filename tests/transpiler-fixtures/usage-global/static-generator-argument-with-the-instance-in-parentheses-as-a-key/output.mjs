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
// The instance stands in parentheses as the key of a read on another object, which hands the class
// nowhere. The argument of a static generator with a parameter pattern still counts as handed over,
// more than this closed class needs: the modules of every `Array` static are added, beside the
// modules the generator itself needs.
class C {
  constructor(seen) {
    this.known = seen[this];
  }
  static *list({
    from
  }) {
    yield from([1]);
  }
}
new C({});
export const first = C.list(Array).next().value;