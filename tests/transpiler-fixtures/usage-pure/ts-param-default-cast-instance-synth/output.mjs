import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _at from "@core-js/pure/actual/instance/at";
// The parameter capture moves into the body. The two array type assertions select array at,
// while the non-null assertion alone leaves the receiver generic.
export function cast(_ref = [1, 2] as number[]) {
  let viaCast = _atMaybeArray(_ref);
  return viaCast;
}
export function assertion(_ref2 = <number[]> [1, 2]) {
  let viaAssertion = _atMaybeArray(_ref2);
  return viaAssertion;
}
export function nonNull(_ref3 = [1, 2]!) {
  let viaNonNull = _at(_ref3);
  return viaNonNull;
}