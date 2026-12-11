import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2;
// Control for proxy-global substitution in a combined optional chain: a local binding
// shadowing `globalThis` must stay verbatim while its methods still narrow to array helpers.
const globalThis = [1, 2];
export const result = null == (_ref = _flatMaybeArray(globalThis)) ? void 0 : _includesMaybeArray(_ref2 = _ref.call(globalThis)).call(_ref2, 1);