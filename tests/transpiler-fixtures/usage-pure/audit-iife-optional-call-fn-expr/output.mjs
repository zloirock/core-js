import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// Optional-call IIFE with a FunctionExpression: `inlineCallReturnExpression` accepts both
// `OptionalCallExpression` and `FunctionExpression`, resolving the receiver to `Map` and
// rewriting `.groupBy(...)` to `_Map$groupBy`.
const out = _Map$groupBy([1], x => x);
export { out };