import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _self from "@core-js/pure/actual/self";
// A nested sequence proxy receiver with trailing redundant hops drops both the
// in-sequence `.self` and trailing `.window`, harvesting buried prefixes in exact source
// evaluation order. String concatenation distinguishes any permutation of prefix effects.
let trace = '';
const oneHop = _flatMaybeArray((trace += 'c', trace += 'd', _self).Array.prototype).call([1, [2]]);
const twoHops = _atMaybeArray((trace += 'e', trace += 'f', _self).Array.prototype).call([1], 0);
const tripleSeq = _includesMaybeArray((trace += 'a', trace += 'b', trace += 'g', _self).Array.prototype).call([1], 1);
export { oneHop, twoHops, tripleSeq, trace };