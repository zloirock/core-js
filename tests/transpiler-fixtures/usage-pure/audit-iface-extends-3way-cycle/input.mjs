// 3-way mutual extends cycle (`A -> B -> C -> A`): parent traversal resolves inherited
// `cProp: string` (`_atMaybeString`) alongside local `aProp: number[]` (`_includesMaybeArray`)
// while cycle detection stops cleanly on `C -> A`.
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface A extends B { aProp: number[] }
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface B extends C { bProp: number[] }
// @ts-expect-error a cyclic type tsc refuses is the shape under test
interface C extends A { cProp: string }
declare const x: A;
x.aProp.includes(1);
// @ts-expect-error reading an inherited member across a cyclic interface
x.cProp.at(0);
