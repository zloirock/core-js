import _Array$from from "@core-js/pure/actual/array/from";
import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// Reassigned `let` / `var` arrow callees with a single dominating unconditional write before the
// call resolve to the overwritten constructor and substitute its static (`_Array$from`, `_Map$groupBy`);
// a conditional write leaves the callee ambiguous and native (`h().from([2])`).
let f = () => Object;
f = () => Array;
const a = _Array$from([1]);
var g = () => Array;
g = () => _Map;
const b = _Map$groupBy([1], x => x);
// NEGATIVE: a conditional write leaves the callee ambiguous - the receiver stays native
let h = () => Array;
if (c) h = () => Object;
const d = h().from([2]);
export { a, b, d };