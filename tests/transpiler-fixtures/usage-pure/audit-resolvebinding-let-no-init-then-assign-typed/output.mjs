import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// `let buf: number[]` declared without init, then assigned from an untyped `unknownSource()`:
// the declared annotation drives `_atMaybeArray` / `_includesMaybeArray` (without it, generic).
declare function unknownSource(): any;
let buf: number[];
buf = unknownSource();
_atMaybeArray(buf).call(buf, 0);
_includesMaybeArray(buf).call(buf, 20);