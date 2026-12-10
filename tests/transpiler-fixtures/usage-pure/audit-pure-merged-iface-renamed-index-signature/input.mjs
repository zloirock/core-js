// Merged interface with renamed type params across an index signature (`Foo<T>`) and a named
// property (`Foo<U>`): for `Foo<string>`, `f.otherProp` resolves to `string` (`_atMaybeString`)
// while `f.anyDynamicKey` resolves to `string[]` (`_includesMaybeArray`), proving both independently.
// @ts-expect-error merged declarations tsc refuses are the shape under test
interface Foo<T> { [k: string]: T[] }
// @ts-expect-error merged declarations tsc refuses are the shape under test
interface Foo<U> { otherProp: U }
// @ts-expect-error a generic named without its type arguments is the shape under test
declare const f: Foo<string>;
f.otherProp.at(0);
f.anyDynamicKey.includes("x");
