// Distributive conditional rename with template check `K extends `${string}_id` ? K : never`
// keeps `user_id` (`_atMaybeArray`) and filters `label` (`r.label.includes(1)` -> generic `_includes`).
type FilterIds<T> = { [K in keyof T as K extends `${string}_id` ? K : never]: T[K] };
declare const r: FilterIds<{ user_id: number[]; label: number[] }>;
r.user_id.at(0);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
r.label.includes(1);
