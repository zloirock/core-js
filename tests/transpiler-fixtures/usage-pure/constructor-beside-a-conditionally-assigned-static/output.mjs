import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Map from "@core-js/pure/actual/map";
import _Object$values from "@core-js/pure/actual/object/values";
var _ref, _ref2;
// Preserve both static methods when splitting the assignment.
// The second constructor comes from the same captured realm.
let g;
try {
  g = _globalThis;
} catch {}
let values, groupBy;
_ref = g, {
  Object: _ref2
} = _ref, values = _ref2 === Object ? _Object$values : _values(_ref2), {
  groupBy
} = _ref === _globalThis ? _Map : _ref.Map;
use(values, groupBy);