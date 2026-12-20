// Optional-call IIFE with a FunctionExpression: `inlineCallReturnExpression` accepts both
// `OptionalCallExpression` and `FunctionExpression`, resolving the receiver to `Map` and
// rewriting `.groupBy(...)` to `_Map$groupBy`.
const out = (function () { return Map; })?.().groupBy([1], x => x);
export { out };
