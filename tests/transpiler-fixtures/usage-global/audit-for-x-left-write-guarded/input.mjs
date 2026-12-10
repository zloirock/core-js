// Writes nested in a `for-x` left-hand side run 0+ times and do not kill the pre-loop `Array`
// value; `fromAsync` and `of` keep both loops observable independently of `for-of` syntax.
let M = Array;
for (const { z = (M = Object) } of []) { void z; }
export const y = M.fromAsync([1]);

let N = Array;
const sink = {};
for (sink[N = Object] in { a: 1 }) { break; }
export const w = N.of(2);
