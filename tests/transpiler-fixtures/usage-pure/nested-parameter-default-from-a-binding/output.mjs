import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
// A local default can stand in for the slot. The method still belongs
// to the supplied array when the default is skipped.
const fallback = [1];
export function read(_ref) {
  var _ref2;
  let find = _findMaybeArray((_ref2 = _ref.items) === void 0 ? fallback : _ref2);
  return find;
}