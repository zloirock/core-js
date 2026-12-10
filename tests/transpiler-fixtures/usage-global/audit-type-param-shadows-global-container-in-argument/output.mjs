import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The shadow holds in a type argument too: an unconstrained `Array` type parameter
// stays unknown, so `.at(0)` falls back to generic instead of narrowing to array.
type Boxed<T> = {
  inner: T;
};
function inArgument<Array>(x: Boxed<Array>) {
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  return x.inner.at(0);
}