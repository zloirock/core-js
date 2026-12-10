// `T[keyof T] | null` union: keyof-self folds to Array and the truthiness guard `if (v)` strips
// `null`, narrowing `v.includes(1)` to `_includesMaybeArray`.
declare const v: { a: number[]; b: number[] }[keyof { a: number[]; b: number[] }] | null;
if (v) v.includes(1);
