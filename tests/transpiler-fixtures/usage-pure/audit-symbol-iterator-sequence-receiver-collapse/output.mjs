import _getIterator from "@core-js/pure/actual/get-iterator";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _globalThis from "@core-js/pure/actual/global-this";
import _self from "@core-js/pure/actual/self";
// Each sequence runs its increment once before the iterator lookup. The single self hop uses self,
// the chain ending in window uses globalThis, and the final iterator call uses self.
let n = 0;
const single = _getIteratorMethod((n += 1, _self));
const deep = _getIteratorMethod((n += 10, _globalThis));
const call = [..._getIterator((n += 100, _self))];
export { single, deep, call, n };