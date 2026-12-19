// IIFE body with a leading `'use strict'` directive ExpressionStatement still resolves through
// single-return inlining for both `Array.from` (`_Array$from`) and `Map.groupBy` (`_Map$groupBy`).
const fromArr = (() => { 'use strict'; return Array; })().from([1, 2]);
const groupMap = (() => { 'use strict'; return Map; })().groupBy([1], x => x);
export { fromArr, groupMap };
