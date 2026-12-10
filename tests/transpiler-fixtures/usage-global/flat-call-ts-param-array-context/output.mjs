import "core-js/modules/es.array.at";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat";
// `x: number[][]` narrows `x` to Array: `.flat()` and `.at(0)` emit only array modules (no `es.string.at`).
function foo(x: number[][]) {
  x.flat();
  x.at(0);
}