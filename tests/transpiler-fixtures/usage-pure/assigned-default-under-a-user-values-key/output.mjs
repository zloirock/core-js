import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// The user property holds an array, even though its name also denotes a method.
// Dispatch on the selected array when the default does not run.
const record = {
  values: [1, 2]
};
let at;
({
  values: _ref = []
} = record);
at = _atMaybeArray(_ref);
use(at);