import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `var arr: string[]` declared without init, then assigned from an untyped `unknownSource()`:
// the declared annotation drives `_atMaybeArray` / `_includesMaybeArray` (without it, generic).
declare function unknownSource(): any;
var arr: string[];
arr = unknownSource();
_atMaybeArray(arr).call(arr, 0);
_includesMaybeArray(arr).call(arr, 'y');