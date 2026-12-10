// Reassigned `let` / `var` arrow callees with a single dominating unconditional write before the
// call resolve to the overwritten constructor and substitute its static (`_Array$from`, `_Map$groupBy`);
// a conditional write leaves the callee ambiguous and native (`h().from([2])`).
let f = () => Object;
f = () => Array;
const a = f().from([1]);
var g = () => Array;
g = () => Map;
const b = g().groupBy([1], x => x);
// NEGATIVE: a conditional write leaves the callee ambiguous - the receiver stays native
let h = () => Array;
if (c) h = () => Object;
const d = h().from([2]);
export { a, b, d };
