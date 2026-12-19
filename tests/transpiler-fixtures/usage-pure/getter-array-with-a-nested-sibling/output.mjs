import _at from "@core-js/pure/actual/instance/at";
// The second position may be an iterator. Its first step must stay
// after the at read, even when the getter returns a fresh array.
export function read(item, rows) {
  const {
      slot: _ref
    } = {
      item,
      rows,
      get slot() {
        return [this.item, this.rows];
      }
    },
    [_ref2, _ref3] = _ref,
    at = _at(_ref2),
    [next] = _ref3;
  return [at, next];
}