import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2;
// A local binding shadowing `globalThis` stays verbatim in the optional chain (no `_globalThis`
// import) while still narrowing its array methods to `_flatMaybeArray` and `_includesMaybeArray`.
const globalThis = [1, 2];
null == (_ref = _flatMaybeArray(globalThis)) ? void 0 : _includesMaybeArray(_ref2 = _ref.call(globalThis)).call(_ref2, 1);