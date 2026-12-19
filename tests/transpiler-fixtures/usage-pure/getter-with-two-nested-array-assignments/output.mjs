import _at from "@core-js/pure/actual/instance/at";
// Both positions contain fresh arrays. The first capture must also
// preserve the method in the second one without repeating the getter.
export function read(items) {
  var _ref, _ref2, _ref3;
  let a, b;
  ({
    slot: _ref
  } = {
    items,
    get slot() {
      return [[this.items], [this.items]];
    }
  });
  [[_ref2], [_ref3]] = _ref, a = _at(_ref2), b = _at(_ref3);
  return [a, b];
}