import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Reading the receiver through a local alias can revisit the
// parameter while its pattern is being lowered. Keep the write.
export function read(xs, other) {
  let box = xs;
  if (other) box = other;
  if (typeof xs === 'function') {
    let flat;
    xs = _at(box);
    flat = _flatMaybeArray(box);
    return [_includes(xs).call(xs, 42), flat];
  }
}