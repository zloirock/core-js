import _Array$from from "@core-js/pure/actual/array/from";
import _getIteratorMethod from "@core-js/pure/actual/get-iterator-method";
import _self from "@core-js/pure/actual/self";
// The iterator lookup reads Array off the self ponyfill when the destructuring receiver crosses the self hop.
const it = _getIteratorMethod(_self.Array);
const from = _Array$from;
it;
from([1]);
export { it, from };