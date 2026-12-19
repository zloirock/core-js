import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// The guard describes the old function. The assignment can replace it
// with an array, so the subsequent includes call still needs a polyfill.
export function read(xs) {
  if (typeof xs === 'function') {
    let flat;
    const _ref = xs;
    xs = _at(_ref);
    flat = _flatMaybeArray(_ref);
    return [_includes(xs).call(xs, 42), flat];
  }
}