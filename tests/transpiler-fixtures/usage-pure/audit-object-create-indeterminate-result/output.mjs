import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _Object$create from "@core-js/pure/actual/object/create";
// `Object.create([1, 2])` inherits `Array.prototype`, so `C.includes(1)` narrows to
// `_includesMaybeArray` alongside the `_Object$create` static rewrite.
const C = _Object$create([1, 2]);
_includesMaybeArray(C).call(C, 1);