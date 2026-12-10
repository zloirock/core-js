import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// A potentially falsy string left operand keeps the two-operand union (`s || [3]`),
// so `.at(-1)` injects both `es.array.at` and `es.string.at`.
let s = '';
if (cond) s = 'ab';
export const r3 = (s || [3]).at(-1);