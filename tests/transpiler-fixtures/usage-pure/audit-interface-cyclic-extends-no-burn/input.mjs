// Cyclic interface extends `A extends B; B extends A`: cycle detection terminates revisit
// cleanly while resolving both own `a.foo` (`_atMaybeArray`) and inherited `a.bar` (`_includesMaybeString`).
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface A extends B { foo: number[]; }
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface B extends A { bar: string; }
declare const a: A;
a.foo.at(0);
// @ts-expect-error reading an inherited member across a cyclic interface
a.bar.includes('x');
