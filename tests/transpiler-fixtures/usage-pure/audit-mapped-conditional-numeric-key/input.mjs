// Mapped-type rename with `K extends string ? K : never` keeps string key `items` (`_atMaybeArray`)
// and filters out numeric literal key `0` (so `r[0].includes('a')` falls back to generic `_includes`).
type StringOnly<T> = { [K in keyof T as K extends string ? K : never]: T[K] };
declare const r: StringOnly<{ items: string[]; 0: string[] }>;
r.items.at(0);
r[0].includes('a');
