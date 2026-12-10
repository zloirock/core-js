import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// A for-head `let`/`const` binding shadows the outer constructor alias for the loop, so an
// inner reassignment does not clobber outer `A` and `A.from([1])` still substitutes `_Array$from`.
const A = Array;
for (let A of []) {
  A = 0;
}
_Array$from([1]);
// A bare-identifier for-head genuinely reassigns the outer `B`, so `B.of(1, 2)` cannot fold
// unconditionally and emits a runtime identity check `(B === Array ? _Array$of : B.of.bind(B))`.
let B = Array;
for (B of [Array]) {}
(B === Array ? _Array$of : B.of.bind(B))(1, 2);