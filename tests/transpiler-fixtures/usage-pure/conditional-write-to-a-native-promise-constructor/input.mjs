// Both writes are skipped. The direct call still needs Promise.try
// on the native constructor. This does not test an enabled write.
function put(target, enabled) {
  (enabled ? target : {}).try = () => 99;
}
put(globalThis, false);
const C = Promise;
put(C, false);
export const r = C.try(() => 7);
