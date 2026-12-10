import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Usage-global keeps the destructure text verbatim and still injects `es.array.of` through an
// effectful IIFE inside an array wrapper (not masked by array-pattern's `es.array.from`).
let calls = 0;
const [{
  of
}] = [(() => {
  calls++;
  return Array;
})()];