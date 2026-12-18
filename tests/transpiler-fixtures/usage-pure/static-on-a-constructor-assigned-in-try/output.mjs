import _globalThis from "@core-js/pure/actual/global-this";
import _Object$values from "@core-js/pure/actual/object/values";
// After the assignment completes, the binding holds the Object slot
// and its static method needs the Object.values polyfill.
let O;
try {
  ({
    Object: O
  } = _globalThis);
} finally {}
use(_Object$values({
  x: 7
}));