import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _pushMaybeArray from "@core-js/pure/actual/array/instance/push";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _self from "@core-js/pure/actual/self";
// Nested sequence proxy receivers collapse recursively to `_self` across instance calls and
// `[Symbol.iterator]` while pushing tags into a shared `log` array in source evaluation order.
const log = [];
const memberDirect = _flatMaybeArray((_pushMaybeArray(log).call(log, 'c'), _pushMaybeArray(log).call(log, 'd'), _self).Array.prototype).call([1, [2]]);
const instanceAt = _atMaybeArray((_pushMaybeArray(log).call(log, 'e'), _pushMaybeArray(log).call(log, 'f'), _self).Array.prototype).call([1], 0);
const symbolIter = _getIteratorMethod((_pushMaybeArray(log).call(log, 'a'), _pushMaybeArray(log).call(log, 'b'), _pushMaybeArray(log).call(log, 'g'), _self).Array.prototype);
const single = _includesMaybeArray((_pushMaybeArray(log).call(log, 'h'), _self).Array.prototype).call([1], 1);
export { memberDirect, instanceAt, symbolIter, single, log };