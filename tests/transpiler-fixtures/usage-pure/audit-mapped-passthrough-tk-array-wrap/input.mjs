// Mapped type body `T[K][]` substitutes `K` per key and wraps each member type in an array:
// `r.x` / `r.y` narrow to Array, and element accesses `r.x[0]` (`number`) / `r.y[0]` (`string`)
// prove per-key `T[K]` substitution survived inside the array wrapper.
type Wrap<T> = { [K in keyof T]: T[K][] };
declare const r: Wrap<{ x: number; y: string }>;
r.x.at(0);
r.y.includes('a');
r.x[0].toFixed(2);
r.y[0].at(0);
