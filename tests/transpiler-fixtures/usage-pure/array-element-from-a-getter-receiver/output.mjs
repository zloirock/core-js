import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The array belongs to the getter. Capture its element before
// extracting at so that this.items stays on the original receiver.
export function read() {
  const {
      slot: _ref
    } = {
      items: [7],
      get slot() {
        return [this.items];
      }
    },
    [_ref2] = _ref,
    at = _atMaybeArray(_ref2);
  return at;
}