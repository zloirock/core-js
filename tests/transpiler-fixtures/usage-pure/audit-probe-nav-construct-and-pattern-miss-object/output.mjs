import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Object destructuring default over a probed nav places the guard inside the default value.
_globalThis.ctorBox = {
  n: 4
};
const {
  missObject = null == _globalThis.window ? void 0 : _self.ctorBox.n
} = {};
export { missObject };