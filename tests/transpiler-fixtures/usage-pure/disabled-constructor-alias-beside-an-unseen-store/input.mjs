// Chrome 100 serves Promise itself, so nothing replaces the constructor the disabled alias names.
// The store through a parameter needs one mark, shared by both reads and compared with the bare
// Promise, without a saved copy of the constructor or the global-this entry.
const P =
  // core-js-disable-next-line
  Promise;
export function patch(target, method) {
  if (method) target.try = method;
}
patch(Promise, null);
export function viaAlias(callback) {
  return P.try(callback);
}
export function viaGlobal(callback) {
  return Promise.try(callback);
}
