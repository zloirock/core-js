import "core-js/modules/es.object.values";
import "core-js/modules/es.global-this";
// After the assignment completes, the binding holds the Object slot
// and its static method needs the Object.values polyfill.
let O;
try {
  ({
    Object: O
  } = globalThis);
} finally {}
use(O.values({
  x: 7
}));