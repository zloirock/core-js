import _at from "@core-js/pure/actual/instance/at";
// The shadow holds in a type argument too: an unconstrained `Array` type parameter
// stays unknown, so `.at(0)` falls back to generic instead of narrowing to array.
type Boxed<T> = {
  inner: T;
};
function inArgument<Array>(x: Boxed<Array>) {
  var _ref;
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  return _at(_ref = x.inner).call(_ref, 0);
}