import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _Math$trunc from "@core-js/pure/actual/math/trunc";
// An assignment in the first argument separates the outer Array.of receiver and the inner Math.trunc receiver.
let hops = 0;
export const assignBetweenRootReads = null == _globalThis.window ? void 0 : _Array$of(hops = 1, null == _globalThis.window ? void 0 : _Math$trunc(2.5));
export { hops };