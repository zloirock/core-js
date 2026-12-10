// `number[] extends string` is disjoint, so the false branch (`number[]`) is picked over `string`:
// `v.includes(0)` narrows to `_includesMaybeArray` (an undecidable check would fall back to generic `_includes`).
type R<T> = T extends string ? string : number[];
declare const v: R<number[]>;
const r = v.includes(0);
export { r };
