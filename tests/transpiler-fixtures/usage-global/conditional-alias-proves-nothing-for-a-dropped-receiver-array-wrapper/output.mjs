import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Conditionally initialized `var G = globalThis` inside an array wrapper injects `es.array.of`
// independently of array-pattern syntax's `es.array.from`.
export function arrayWrapper(flag) {
  if (flag) {
    var G = globalThis;
  }
  const [{
    Array: {
      of
    }
  }] = [G];
  return of(4);
}