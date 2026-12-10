// Multi-generic `fn<T, U>(...xs: T[]): [T, U]`: `T` binds to `string` from the rest args
// (`s.at(0)` -> `_atMaybeString`), while `U` stays unbound (`u.includes('a')` -> generic `_includes`).
function fn<T, U>(...xs: T[]): [T, U] { return [xs[0], null as any]; }
const [s, u] = fn('a', 'b', 'c');
s.at(0);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
u.includes('a');
