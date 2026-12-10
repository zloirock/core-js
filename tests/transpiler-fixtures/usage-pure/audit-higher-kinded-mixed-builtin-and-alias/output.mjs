import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref;
// Both HKT paths in one file: `Wrap<Array, ...>` via the Type-object lane (built-in F), and
// `Wrap<Boxed, ...>` via the AST splice lane (user-alias F). Both `.at` and `.includes` are
// polymorphic across Array and String, proving each lane narrows to Array independently.
type Boxed<T> = {
  val: T;
};
// @ts-expect-error a higher-kinded application tsc refuses is the shape under test
type Wrap<F, X> = F<X>;
// @ts-expect-error a generic named without its type arguments is the shape under test
declare const a: Wrap<Array, string>;
// @ts-expect-error a generic named without its type arguments is the shape under test
declare const b: Wrap<Boxed, string[]>;
_atMaybeArray(a).call(a, 0);
_includesMaybeArray(_ref = b.val).call(_ref, 'x');