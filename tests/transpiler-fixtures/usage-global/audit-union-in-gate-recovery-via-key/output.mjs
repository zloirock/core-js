import "core-js/modules/es.array.of";
import "core-js/modules/es.global-this";
// A conditionally reassigned key (`'nonexistent'` -> `'of'`) on `Array` injects only `es.array.of`
// via `in`-probe union recovery.
let K = 'nonexistent';
if (globalThis.cond) K = 'of';
export const viaKey = K in Array;