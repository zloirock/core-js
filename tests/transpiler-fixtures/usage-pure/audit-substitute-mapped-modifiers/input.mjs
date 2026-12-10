// Mapped type with `-readonly` and `+?` modifiers preserves the member set; substitution must
// descend into `T[K]` so the concrete `data: number[]` survives both modifiers.
type MutableOptional<T> = { -readonly [K in keyof T]+?: T[K] };
declare function probe<T>(arg: T): MutableOptional<T>;
const r = probe<{ readonly data: number[] }>(null!);
r.data?.at(0);
