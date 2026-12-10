import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _globalThis from "@core-js/pure/actual/global-this";
var _ref, _ref2;
// The runtime-object peel before a global lookup snips optional chains and assignment wrappers
// alike, so multi-family instance methods on the results narrow to `_atMaybeArray` / `_includesMaybeArray`.
_atMaybeArray(_ref = new _globalThis.Array()).call(_ref, 0);
let a;
_includesMaybeArray(_ref2 = (a = Array, _Array$from)([1])).call(_ref2, 1);