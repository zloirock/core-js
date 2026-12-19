import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Object-literal getter returning an array literal: object-member resolution follows the
// getter body's return value and narrows `obj.fn.at(0)` to `_atMaybeArray`.
const obj = {
  get fn() {
    return [1, 2, 3];
  }
};
_atMaybeArray(_ref = obj.fn).call(_ref, 0);