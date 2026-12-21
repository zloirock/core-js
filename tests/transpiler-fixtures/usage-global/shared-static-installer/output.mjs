import "core-js/modules/es.promise.try";
// The first call patches the realm, the second patches Promise itself.
// A later call must see the installed method even when the target needs Promise.try.
function put(target) {
  target.try = () => 99;
}
put(globalThis);
put(Promise);
export const r = Promise.try(() => 7);