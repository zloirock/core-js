import _at from "@core-js/pure/actual/instance/at";
// Nested array and conditional string parameter defaults widen on open callers in global mode.
// Pure rewrites the array element generically and leaves the conditional default native.
export function fromArray(_ref = ['abc']) {
  let [_ref2] = _ref;
  let at = _at(_ref2);
  return at;
}
export function fromCond({
  includes
} = cond ? 'a' : 'b') {
  return includes;
}