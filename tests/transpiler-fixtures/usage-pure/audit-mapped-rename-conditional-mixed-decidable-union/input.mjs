// Conditional rename `K extends 'items' | SomeRef` where `type SomeRef = number` resolves
// decidably: string literal `'items'` matches (`_atMaybeArray`) while `'other'` fails both
// branches and is filtered out (`_includes` generic fallback).
type SomeRef = number;
type Pick1<T> = { [K in keyof T as K extends 'items' | SomeRef ? K : never]: T[K] };
declare const r: Pick1<{ items: number[]; other: string }>;
r.items.at(0);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
r.other.includes('a');
