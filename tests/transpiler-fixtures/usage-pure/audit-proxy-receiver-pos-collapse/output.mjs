import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _self from "@core-js/pure/actual/self";
// Proxy-global receivers wrapped in an array element or object-literal property collapse their
// `.self` hop to `_self.Array.prototype` and narrow `.includes` / `.at` to the Array variants.
const arrayElem = _includesMaybeArray([_self.Array.prototype][0]).call([1], 1);
const objMember = _atMaybeArray({
  box: _self.Array.prototype
}.box).call([1], 0);
export { arrayElem, objMember };