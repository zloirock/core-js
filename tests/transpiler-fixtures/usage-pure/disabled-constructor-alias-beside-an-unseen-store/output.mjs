import _Promise$try from "@core-js/pure/actual/promise/try";
var _Promise$tryWritten;
// Chrome 100 serves Promise itself, so nothing replaces the constructor the disabled alias names.
// The store through a parameter needs one mark, shared by both reads and compared with the bare
// Promise, without a saved copy of the constructor or the global-this entry.
// core-js-disable-next-line
const P =
// core-js-disable-next-line
Promise;
export function patch(target, method) {
  if (method) target.try = method, target === Promise && (_Promise$tryWritten = true);
}
patch(Promise, null);
export function viaAlias(callback) {
  return (!_Promise$tryWritten ? {
    try: _Promise$try.bind(P)
  } : P).try(callback);
}
export function viaGlobal(callback) {
  return (!_Promise$tryWritten ? {
    try: _Promise$try.bind(Promise)
  } : Promise).try(callback);
}