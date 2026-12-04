import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// The optional chain guards a call to get(). Its result receives at under a plain property name.
_globalThis.claimBox = {
  list: ['ab', 'cd'],
  get: function () {
    return ['ef'];
  }
};
export const callReceiverStaticKey = null == (_ref = _globalThis.window) ? void 0 : _at(_ref2 = _ref.claimBox.get()).call(_ref2, 0);