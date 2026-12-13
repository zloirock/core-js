import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _self from "@core-js/pure/actual/self";
// the optional-call twin drives the guarded-combine emission through the same guard
let y2 = {};
switch (_findLastMaybeArray(_self.Array.prototype)?.call([1, 2], v => v > 1)) {
  case 1:
    let globalThis = y2;
    break;
}
export { y2 };