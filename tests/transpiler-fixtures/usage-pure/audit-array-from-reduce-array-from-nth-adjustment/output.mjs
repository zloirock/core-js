import _Array$from from "@core-js/pure/actual/array/from";
import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
var _ref;
// Both array operations use the pure Array.from as a receiver factory and callback. For this target reduce
// stays native and map uses the array instance helper.
const r = _Array$from(x).reduce(_Array$from, init);
const s = _mapMaybeArray(_ref = _Array$from(x)).call(_ref, _Array$from);