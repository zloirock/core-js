import _at from "@core-js/pure/actual/instance/at";
// `Renamed<Source>['_items' | '_tags']` where `items: number[]` and `tags: string`: folding BOTH
// keys of the union yields `number[] | string` -> generic `_at` (a bug reading only the first key
// would falsely narrow to `_atMaybeArray`).
type Renamed<T> = { [K in keyof T as `_${K & string}`]: T[K] };
type Source = {
  items: number[];
  tags: string;
};
declare const v: Renamed<Source>['_items' | '_tags'];
_at(v).call(v, 0);