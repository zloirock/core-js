import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
var _ref;
// The first optional call guards the array before flat. The second guards its result before at.
null == (_ref = arr == null ? void 0 : _flatMaybeArray(arr).call(arr)) ? void 0 : _at(_ref).call(_ref, -1);