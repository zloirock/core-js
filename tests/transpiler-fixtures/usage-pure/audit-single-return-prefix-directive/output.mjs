import _Array$from from "@core-js/pure/actual/array/from";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// IIFE body with a leading `'use strict'` directive ExpressionStatement still resolves through
// single-return inlining for both `Array.from` (`_Array$from`) and `Map.groupBy` (`_Map$groupBy`).
const fromArr = _Array$from([1, 2]);
const groupMap = _Map$groupBy([1], x => x);
export { fromArr, groupMap };