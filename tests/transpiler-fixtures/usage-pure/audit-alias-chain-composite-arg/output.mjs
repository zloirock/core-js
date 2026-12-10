import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2;
// chained generic aliases with a composite type parameter: `A<T> = B<T[]>; B<U> = U[]`.
// when resolving `A<string>`, deep alias substitution resolves `string[][]` so the first two
// `.at(0)` hops emit `_atMaybeArray` and the third hop observes the substituted `string` (`_atMaybeString`).
type A<T> = B<T[]>;
type B<U> = U[];
declare const x: A<string>;
null == (_ref = null == (_ref2 = _atMaybeArray(x).call(x, 0)) ? void 0 : _atMaybeArray(_ref2).call(_ref2, 0)) ? void 0 : _atMaybeString(_ref).call(_ref, 0);