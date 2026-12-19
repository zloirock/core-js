import _Array$of from "@core-js/pure/actual/array/of";
import _at from "@core-js/pure/actual/instance/at";
var _ref;
// The outer default cannot replace the leaf default. The inner read still
// selects the fallback on a missing property of the supplied static.
let method;
method = (_ref = _at(_Array$of)) === void 0 ? 17 : _ref;
use(method);