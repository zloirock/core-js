// Usage-global keeps statements verbatim and loads each distinct receiver/static module
// (`from`, `groupBy`, `String.prototype.at`, `Set`, `Map`, `Promise`, `WeakMap`, `Reflect`, `WeakSet`, `Iterator`, `of`).
'from' in Array;
'groupBy' in Object;
'at' in String.prototype;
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
  /* kept */ 'of' in Array;
}
