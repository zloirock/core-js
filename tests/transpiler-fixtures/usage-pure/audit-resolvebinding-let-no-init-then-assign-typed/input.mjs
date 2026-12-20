// `let buf: number[]` declared without init, then assigned from an untyped `unknownSource()`:
// the declared annotation drives `_atMaybeArray` / `_includesMaybeArray` (without it, generic).
declare function unknownSource(): any;
let buf: number[];
buf = unknownSource();
buf.at(0);
buf.includes(20);
