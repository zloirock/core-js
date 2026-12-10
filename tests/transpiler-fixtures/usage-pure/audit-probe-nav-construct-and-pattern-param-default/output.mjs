import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _self from "@core-js/pure/actual/self";
// Function parameter destructuring default over a probed nav with an optional `.at(0)` wraps the
// guard and memoized `_at` inside an arrow IIFE in the default slot.
_globalThis.ctorBox = {
  list: ['ab', 'cd']
};
function withParamDefault({
  missParam = (() => {
    var _ref;
    return null == (_ref = null == _globalThis.window ? void 0 : _self.ctorBox.list) ? void 0 : _at(_ref).call(_ref, 0);
  })()
} = {}) {
  return missParam;
}
export const paramDefault = withParamDefault();