// Cyclic generic default `type R<T = R<T>>`: uninstantiated `R` invokes the cyclic default and terminates
// safely at generic `_at`, while explicit `R<number[]>` still narrows to `_includesMaybeArray`.
// @ts-expect-error a cyclic type tsc refuses is the shape under test
type R<T = R<T>> = { value: T };
declare const x: R<number[]>;
x.value.includes(1);
declare const y: R;
// @ts-expect-error the cyclic default resolves to unknown/generic _at
y.value.at(-1);
