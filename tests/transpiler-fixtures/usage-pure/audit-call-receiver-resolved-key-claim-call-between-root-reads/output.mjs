import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _Math$trunc from "@core-js/pure/actual/math/trunc";
// Calling bump in the first argument separates the outer Array.of receiver and the inner Math.trunc receiver.
let hops = 0;
function bump() {
  hops += 1;
  return 0;
}
export const callBetweenRootReads = null == _globalThis.window ? void 0 : _Array$of(bump(), null == _globalThis.window ? void 0 : _Math$trunc(1.5));
export { hops };