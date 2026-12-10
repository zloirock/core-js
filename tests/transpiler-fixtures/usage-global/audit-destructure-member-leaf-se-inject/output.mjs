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
// Usage-global resolves `Array.of` through an effectful IIFE under a member hop inside an array
// wrapper and injects `es.array.of` independently of array-pattern syntax.
let calls = 0;
const [{
  of
}] = [(() => {
  calls++;
  return globalThis;
})().Array];