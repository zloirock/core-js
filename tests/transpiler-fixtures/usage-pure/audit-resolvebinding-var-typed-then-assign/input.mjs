// `var arr: string[]` declared without init, then assigned from an untyped `unknownSource()`:
// the declared annotation drives `_atMaybeArray` / `_includesMaybeArray` (without it, generic).
declare function unknownSource(): any;
var arr: string[];
arr = unknownSource();
arr.at(0);
arr.includes('y');
