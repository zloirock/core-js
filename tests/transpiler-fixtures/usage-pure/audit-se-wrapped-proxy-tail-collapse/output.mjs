import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _flatMapMaybeArray from "@core-js/pure/actual/array/instance/flat-map";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _self from "@core-js/pure/actual/self";
// SE-wrapped proxy-global chains ending in `.self` or `.self.window` collapse onto `_self` while
// preserving the prefix effect ahead of it (`(eff('a'), _self).Array.prototype`).
let log = [];
function eff(tag) {
  _pushMaybeArray(log).call(log, tag);
  return tag;
}
const callInst = _flatMaybeArray((eff('a'), _self).Array.prototype).call([1, [2]]);
const prefixRoot = _includesMaybeArray((eff('b'), _self).Array.prototype).call([1], 1);
const flatMap = _flatMapMaybeArray((eff('c'), _self).Array.prototype);
const doubleHop = _atMaybeArray((eff('d'), _self).Array.prototype).call([5, 6], 0);
export { callInst, prefixRoot, flatMap, doubleHop, log };