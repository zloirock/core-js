import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// Chained optional instance calls capture `fn()` once in `_ref2` and the intermediate
// `at(0)` result once in `_ref`, so neither receiver is evaluated twice.
null == (_ref = null == (_ref2 = fn()) ? void 0 : _at(_ref2).call(_ref2, 0)) ? void 0 : _flatMaybeArray(_ref).call(_ref);