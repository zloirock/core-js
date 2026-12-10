// A dead statement a claim renders into a no-op - a folded static or array-instance `in` test,
// or a read respelled to a minted import - leaves, as does such an element ahead of a sequence
// value (its comment staying behind); `finally in Promise.prototype` stays because `Promise.prototype`
// does not fold, along with unserved keys, plain literals, lone arms, sequence values and directives.
'from' in Array;
'groupBy' in Object;
'flat' in [];
'finally' in Promise.prototype;
globalThis.Set;
Map;
Promise.resolve;
('allSettled' in Promise, run());
globalThis.WeakMap.prototype;
'unknownKey' in Object;
0;
void 0;
if (ready) Reflect;
export const last = (run(), WeakSet);
export function strictFromHere() {
  globalThis.Iterator;
  'use strict';
  return this;
}
export function lastLeavesItsComment() {
  run();
  /* kept */ 'from' in Array;
}
