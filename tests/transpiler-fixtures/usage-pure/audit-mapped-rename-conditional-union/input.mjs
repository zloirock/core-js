// Union extends-side `K extends 'a' | 'b' ? K : never` retains matching keys (`a` -> `_atMaybeArray`,
// `b` -> `_includesMaybeString`) and filters non-matching key `c` (`r.c.at(0)` -> generic `_at`).
type Pick2<T> = { [K in keyof T as K extends 'a' | 'b' ? K : never]: T[K] };
declare const r: Pick2<{ a: number[]; b: string; c: number[] }>;
r.a.at(0);
r.b.includes('x');
// @ts-expect-error the member read is the probe, and the right answer is a type without it
r.c.at(0);
