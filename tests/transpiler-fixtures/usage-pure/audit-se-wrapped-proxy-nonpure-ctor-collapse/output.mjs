import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// SE-wrapped proxy-global chains with non-pure web constructors collapse `.self` to `_self` and
// `.window` to `_globalThis` while preserving the buried call effect.
let log = [];
function eff(tag) {
  _pushMaybeArray(log).call(log, tag);
  return tag;
}
const ctorRead = (eff('a'), _self).Headers;
const protoMethod = (eff('b'), _self).Element.prototype.remove;
const optionalProto = (eff('c'), _globalThis).Range?.prototype?.cloneRange;
export { ctorRead, protoMethod, optionalProto, log };