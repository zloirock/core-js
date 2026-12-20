import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
// Select the receiver once, then dispatch both methods on that value.
// A supplied slot skips the fallback entirely.
export function read(box) {
  function use(_ref = {
    y: box.list
  }) {
    let {
        y: _ref2 = fallback()
      } = _ref,
      at = _at(_ref2),
      includes = _includes(_ref2);
    return [at, includes];
  }
  return use();
}