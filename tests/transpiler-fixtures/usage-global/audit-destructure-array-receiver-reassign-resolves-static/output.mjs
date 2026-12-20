import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Nested array-wrapper destructure `const [{ of }] = w` injects `es.array.of` even when `w` is
// reassigned afterward, observable independently of array-pattern's `es.array.from`.
let w = [Array];
const [{
  of
}] = w;
of(1, 2, 3);
w = [];