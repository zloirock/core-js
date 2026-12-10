import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _Error from "@core-js/pure/actual/error";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// SE-wrapped proxy-global chains in terminal read positions collapse `.self` to `_self` (or
// whole-swap `_Error` for pure constructors) and `.window` to `_globalThis`.
let log = [];
function eff(tag) {
  _pushMaybeArray(log).call(log, tag);
  return tag;
}
const bareStatic = (eff('a'), _self).Array;
const nonGlobal = (eff('b'), _self).customProp;
const windowHop = (eff('c'), _globalThis).String;
class Extended extends (eff('d'), _Error) {}
export { bareStatic, nonGlobal, windowHop, Extended, log };