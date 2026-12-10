import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Tuple rest element `...string[]` narrows both `T[2]` (`.at`) and `T[5]` (`.includes`) strictly to String.
type T = [number, ...string[]];
function f(x: T[2], y: T[5]) {
  x.at(0);
  y.includes('a');
}