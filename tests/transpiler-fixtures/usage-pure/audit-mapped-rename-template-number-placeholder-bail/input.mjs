// Decimal, exponential, and leading-zero keys match `id_${number}` (`_atMaybeArray` /
// `_includesMaybeArray`), while alphabetic `id_abc` is filtered out (generic `_at`).
type Pick2<T> = { [K in keyof T as K extends `id_${ number }` ? K : never]: T[K] };
declare const r: Pick2<{ id_42: string[]; id_7e1: number[]; id_08: string[]; id_abc: string[]; other: symbol }>;
r.id_42.at(0);
r.id_7e1.includes(1);
r.id_08.at(-1);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
r.id_abc.at(0);
