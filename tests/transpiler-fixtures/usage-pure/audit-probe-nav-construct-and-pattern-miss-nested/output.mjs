import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Nested object destructuring default over a probed nav places the guard inside the inner default.
_globalThis.ctorBox = {
  n: 4
};
const {
  deep: {
    missNested = null == _globalThis.window ? void 0 : _self.ctorBox.n
  } = {}
} = {};
export { missNested };