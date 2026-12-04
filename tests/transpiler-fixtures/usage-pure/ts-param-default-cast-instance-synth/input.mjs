// The parameter capture moves into the body. The two array type assertions select array at,
// while the non-null assertion alone leaves the receiver generic.
export function cast({ at: viaCast } = ([1, 2] as number[])) {
  return viaCast;
}
export function assertion({ at: viaAssertion } = (<number[]>[1, 2])) {
  return viaAssertion;
}
export function nonNull({ at: viaNonNull } = [1, 2]!) {
  return viaNonNull;
}
