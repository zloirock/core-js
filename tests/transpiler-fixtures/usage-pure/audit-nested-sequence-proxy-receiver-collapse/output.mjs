import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _self from "@core-js/pure/actual/self";
// A proxy-global receiver wrapped in nested sequences collapses to the root and harvests
// dropped prefixes in exact source evaluation order across consuming forms and nesting
// depths. String concatenation distinguishes any permutation of prefix effects.
let trace = '';
const memberDirect = _flatMaybeArray((trace += 'c', trace += 'd', _self).Array.prototype).call([1, [2]]);
const instanceAt = _atMaybeArray((trace += 'e', trace += 'f', _self).Array.prototype).call([1], 0);
const symbolIter = _getIteratorMethod((trace += 'a', trace += 'b', trace += 'g', _self).Array.prototype);
const single = _includesMaybeArray((trace += 'h', _self).Array.prototype).call([1], 1);
export { memberDirect, instanceAt, symbolIter, single, trace };