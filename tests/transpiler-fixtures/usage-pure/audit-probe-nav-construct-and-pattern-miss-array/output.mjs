import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// Array destructuring default over a probed nav places the guard and generic `_at` inside the default.
_globalThis.ctorBox = {
  list: ['ab', 'cd']
};
const [missArray = null == (_ref = _globalThis.window) ? void 0 : _at(_ref2 = _ref.ctorBox.list).call(_ref2, 0)] = [];
export { missArray };