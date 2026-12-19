import "core-js/modules/es.promise.try";
// Promise exists on this target but try needs a polyfill.
// Skipping both writes must leave the polyfill available.
function put(target, enabled) {
  (enabled ? target : {}).try = () => 99;
}
put(globalThis, false);
const C = Promise;
put(C, false);
export const r = C.try(() => 7);