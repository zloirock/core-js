import _at from "@core-js/pure/actual/instance/at";
// The object in the first position is the getter receiver.
// A detached return would pair the method with the caller instead.
export function read() {
  const {
      slot: _ref
    } = {
      at: 42,
      get slot() {
        return [this];
      }
    },
    [_ref2] = _ref,
    at = _at(_ref2);
  return at;
}