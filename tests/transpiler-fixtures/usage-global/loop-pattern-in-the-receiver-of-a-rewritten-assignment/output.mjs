import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A loop head destructures a method off the elements of an outer binding, inside the receiver
// of an assignment pattern. Global mode leaves the statement whole: `includes` of an unknown
// element takes the array, string and iterator modules, and the computed iterator key and
// the loop take the iteration modules.
export function iteratorOf(list) {
  let method;
  ({
    Array: {
      [Symbol.iterator]: method
    }
  } = pick(() => {
    for (const {
      includes
    } of list) use(includes);
  }));
  return method;
}