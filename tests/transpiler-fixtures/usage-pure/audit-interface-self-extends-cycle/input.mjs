// Transitive interface extends cycle `A extends B; B extends A`: visited-set propagation stops
// re-entry while resolving both own `x.a` (`_atMaybeArray`) and inherited `x.b` (`_includesMaybeString`).
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface A extends B {
  a: number[];
}
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface B extends A {
  b: string;
}
declare const x: A;
x.a.at(0);
// @ts-expect-error reading an inherited member across a cyclic interface
x.b.includes('a');
