import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _self from "@core-js/pure/actual/self";
// Nested sequence proxy receivers with trailing redundant hops harvest buried prefixes in source
// evaluation order: pushing distinct tags into a shared `log` array makes any reversal observable.
const log = [];
const oneHop = _flatMaybeArray((_pushMaybeArray(log).call(log, 'c'), _pushMaybeArray(log).call(log, 'd'), _self).Array.prototype).call([1, [2]]);
const twoHops = _atMaybeArray((_pushMaybeArray(log).call(log, 'e'), _pushMaybeArray(log).call(log, 'f'), _self).Array.prototype).call([1], 0);
const tripleSeq = _includesMaybeArray((_pushMaybeArray(log).call(log, 'a'), _pushMaybeArray(log).call(log, 'b'), _pushMaybeArray(log).call(log, 'g'), _self).Array.prototype).call([1], 1);
export { oneHop, twoHops, tripleSeq, log };