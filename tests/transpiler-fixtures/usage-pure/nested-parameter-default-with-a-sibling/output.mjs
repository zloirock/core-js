import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
// The sibling remains in order. Only a missing slot runs the factory,
// and the supplied value also needs the instance method.
export function read(_ref, extra) {
  var _ref2;
  let {
    id
  } = _ref;
  let find = _findMaybeArray((_ref2 = _ref.items) === void 0 ? loadItems(1) : _ref2);
  return [id, find, extra];
}