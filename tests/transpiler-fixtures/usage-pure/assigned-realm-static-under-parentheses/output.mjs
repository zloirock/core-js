import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Object$values from "@core-js/pure/actual/object/values";
var _ref;
// A write in try may not run. Guard the selected constructor before
// choosing Object.values for the computed assignment target.
let g;
try {
  g = _globalThis;
} catch {}
({
  Object: _ref
} = g);
({} = _ref), o[k] = _ref === Object ? _Object$values : _values(_ref);