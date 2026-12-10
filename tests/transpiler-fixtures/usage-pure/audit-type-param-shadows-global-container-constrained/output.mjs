import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// What the parameter shadows is the global, not itself: a constraint on a container-named
// parameter still resolves, so `.at(0)` narrows to the array entry rather than generic.
function constrained<Array extends number[]>(x: Array) {
  return _atMaybeArray(x).call(x, 0);
}