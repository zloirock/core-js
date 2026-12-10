import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2;
// Cyclic generic default `type R<T = R<T>>`: uninstantiated `R` invokes the cyclic default and terminates
// safely at generic `_at`, while explicit `R<number[]>` still narrows to `_includesMaybeArray`.
// @ts-expect-error a cyclic type tsc refuses is the shape under test
type R<T = R<T>> = {
  value: T;
};
declare const x: R<number[]>;
_includesMaybeArray(_ref = x.value).call(_ref, 1);
declare const y: R;
// @ts-expect-error the cyclic default resolves to unknown/generic _at
_at(_ref2 = y.value).call(_ref2, -1);