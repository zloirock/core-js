import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
// Both reads address the original parameter, even after the first assignment
// rebinds it. Keep the receiver until the second read.
export function read(xs) {
  let flat;
  const _ref = xs;
  xs = _at(_ref);
  flat = _flatMaybeArray(_ref);
  return flat;
}