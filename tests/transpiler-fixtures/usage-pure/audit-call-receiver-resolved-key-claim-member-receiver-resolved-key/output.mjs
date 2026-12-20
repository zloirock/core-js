import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// The optional chain guards the list receiver. The computed key increments k before selecting at.
_globalThis.claimBox = {
  list: ['ab', 'cd'],
  get: function () {
    return ['ef'];
  }
};
let k = 0;
export const memberReceiverResolvedKey = null == (_ref = _globalThis.window) ? void 0 : (_ref2 = _ref.claimBox.list, k++, _at(_ref2).call(_ref2, 0));
export { k };