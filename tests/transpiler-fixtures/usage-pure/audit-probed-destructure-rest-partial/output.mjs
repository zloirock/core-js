import _globalThis from "@core-js/pure/actual/global-this";
import _Math$trunc from "@core-js/pure/actual/math/trunc";
import _Number$isInteger from "@core-js/pure/actual/number/is-integer";
import _self from "@core-js/pure/actual/self";
// Reject a missing receiver before binding the method. The native rest
// copy then excludes the constructor.
const _ref = null == _globalThis.window ? void 0 : _self,
  viaRestDeclinedAnchor = ({} = _ref, _Math$trunc),
  {
    Math: {},
    ...viaRestRest
  } = _ref;
export { viaRestDeclinedAnchor, viaRestRest };
export const viaPartialProbed = _Number$isInteger;
export const {
  customZ: viaPartialCustom
} = null == _globalThis.window ? void 0 : _self.Number;