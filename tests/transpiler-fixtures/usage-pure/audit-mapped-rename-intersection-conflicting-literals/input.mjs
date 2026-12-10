// `evalRenameTemplate` intersection branch: conflicting concrete literals `'a' & 'b'` bail to
// empty/unresolved rather than keeping original keys or collapsing onto either `'a'` or `'b'`.
type Conflict<T> = { [K in keyof T as 'a' & 'b']: T[K] };
declare const r: Conflict<{ items: number[]; nums: number[] }>;
// @ts-expect-error the member read is the probe, and the right answer is a type without it
r.items.at(0);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
r.a.includes(1);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
r.b.at(1);
