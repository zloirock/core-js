import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _sliceMaybeArray from "@core-js/pure/actual/array/instance/slice";
import _self from "@core-js/pure/actual/self";
// Instance methods reached through proxy-hop `Array.prototype` receivers collapse their proxy
// hops to `_self.Array.prototype` (`_sliceMaybeArray`, `_flatMaybeArray`, native `indexOf`).
const sliced = _sliceMaybeArray(_self.Array.prototype).call([1, 2, 3], 1);
const found = _self.Array.prototype.indexOf.call([1, 2, 3], 2);
const flat = _flatMaybeArray(_self.Array.prototype).call([[1]]);
export { sliced, found, flat };