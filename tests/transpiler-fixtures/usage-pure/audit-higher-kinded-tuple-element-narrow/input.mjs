// Higher-kinded apply with a tuple type-arg: `Wrap<Array, [string, number]>` substitutes the
// tuple into `Array`'s element slot, so `xs[0]` narrows to Array (`_includesMaybeArray`) and
// `xs[0][0]` narrows to String (`_atMaybeString`).
// @ts-expect-error a higher-kinded application tsc refuses is the shape under test
type Wrap<F, X> = F<X>;
// @ts-expect-error a generic named without its type arguments is the shape under test
declare const xs: Wrap<Array, [string, number]>;
xs[0].includes(1);
xs[0][0].at(0);
