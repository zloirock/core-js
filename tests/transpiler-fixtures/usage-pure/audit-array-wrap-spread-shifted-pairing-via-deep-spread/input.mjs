// A spread BEFORE an array-wrap slot shifts every later runtime position, so the pattern slot no longer pairs with the literal
// init element at the same index - the binding may land on any spread element instead.
let tail = [{}, {}];
// deep array-wrap layers: the spread shifts the INNER level, so the later Iterator.from takes a runtime guard
const [[i0, { Iterator: I }]] = [[...tail, globalThis]];
export const viaDeepSpread = I.from([0, 3]);
// the ASSIGNMENT form pairs the same way: a spread-shifted slot takes the runtime guard on Promise.try
let ax, AM;
([ax, { Promise: AM }] = [...tail, globalThis]);
export const viaAssign = AM.try(() => 1);
