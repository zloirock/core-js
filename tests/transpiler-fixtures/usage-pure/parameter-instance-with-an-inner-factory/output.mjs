import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
// The factory supplies a missing slot. A supplied slot needs the same method
// without calling the factory.
export function read(_ref) {
  var _ref2;
  let find = _findMaybeArray((_ref2 = _ref.items) === void 0 ? loadItems() : _ref2);
  return find;
}