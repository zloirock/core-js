import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2;
// object-literal alias with two members referencing the same inner param; both
// members narrow to Array via polymorphic `at` and `includes`.
type Twin<U> = {
  left: U;
  right: U;
};
type Box<T> = T[];
type Wrap<T> = Twin<Box<T>>;
declare const x: Wrap<string>;
_atMaybeArray(_ref = x.left).call(_ref, 0);
_includesMaybeArray(_ref2 = x.right).call(_ref2, 'a');