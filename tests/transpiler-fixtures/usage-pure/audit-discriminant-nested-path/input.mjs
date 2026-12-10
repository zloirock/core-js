// Nested discriminant paths (`if`, `switch`, optional chain, deep path) each use a polymorphic method
// (`at`, `includes`, `find`, `flatMap`) so dropping any guard flips from Array helper to generic.
type U = { m: { k: 'a' }, xs: number[] } | { m: { k: 'b' }, xs: string };
function gn(u: U) { if (u.m.k === 'a') u.xs.at(0); }
// switch over a nested discriminant narrows its cases
// @ts-expect-error a runtime guard narrows the receiver where tsc does not, and the read sees the runtime value
function gs(u: U) { switch (u.m.k) { case 'a': u.xs.includes(1); } }
// an optional-chained test still narrows the positive branch
// @ts-expect-error a runtime guard narrows the receiver where tsc does not, and the read sees the runtime value
function go(u: U) { if (u?.m?.k === 'a') u.xs.find(Boolean); }
// deeper chains walk hop by hop
type D = { a: { b: { c: 'x' } }, xs: number[] } | { a: { b: { c: 'y' } }, xs: string };
// @ts-expect-error a runtime guard narrows the receiver where tsc does not, and the read sees the runtime value
function gd(u: D) { if (u.a.b.c === 'x') u.xs.flatMap(x => [x]); }
