// A closure read textually before its alias write / hoisted declaration emits a runtime constructor
// identity guard (preserving the TypeError if called before the write), while reads after fold directly.
let M;
const early = () => typeof M.groupBy;
({ Map: M } = globalThis);
export const r = [early(), typeof M.groupBy];
const hoisted = () => typeof P.try;
var { Promise: P } = globalThis;
export const q = [hoisted(), typeof P.try];
