import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
var _ref, _ref2;
// Probed nav inside an `.at(...)` index argument does not break literal-array narrowing:
// `['ab', 'cd'].at(...)` narrows to `_atMaybeArray` and its element narrows `?.includes('a')` to `_includesMaybeString`.
_globalThis.ctorBox = {
  list: ['ab', 'cd']
};
export const typedNarrowing = null == (_ref = (_atMaybeArray(_ref2 = ['ab', 'cd']) || 0).call(_ref2, (null == _globalThis.window ? void 0 : _self.ctorBox.list) ? 0 : 1)) ? void 0 : _includesMaybeString(_ref).call(_ref, 'a');