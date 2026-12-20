import _at from "@core-js/pure/actual/instance/at";
// The getter builds a fresh array by spreading its input. Read the
// element from that array without moving the spread out of the getter.
export function read(items) {
  const {
      slot: _ref
    } = {
      items,
      get slot() {
        return [...this.items];
      }
    },
    [_ref2, _ref3] = _ref,
    at = _at(_ref2),
    next = _ref3;
  return [at, next];
}