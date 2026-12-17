import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref, _ref2;
// Both defaults stay live. The fallback for the method runs only after
// dispatch on the supplied or default receiver, even on a field named values.
const record = {
  values: [1, 2]
};
let at;
({
  values: _ref = []
} = record);
at = (_ref2 = _atMaybeArray(_ref)) === void 0 ? 1 : _ref2;
use(at);