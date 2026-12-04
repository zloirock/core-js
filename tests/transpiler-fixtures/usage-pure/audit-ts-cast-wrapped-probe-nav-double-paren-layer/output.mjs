import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _self from "@core-js/pure/actual/self";
var _ref;
// Double parentheses enclose the optional realm navigation before the arr read and optional at call.
_globalThis.tsBox = {
  n: 4,
  inner: {
    n: 5
  },
  list: ['ab', 'cd']
};
export const doubleParenLayer = null == (_ref = (null == _globalThis.window ? void 0 : _self.tsBox).arr) ? void 0 : _at(_ref).call(_ref, 0);