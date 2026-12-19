import "core-js/modules/es.array.at";
// What the parameter shadows is the global, not itself: a constraint on a container-named
// parameter still resolves, so `.at(0)` narrows to the array entry rather than generic.
function constrained<Array extends number[]>(x: Array) {
  return x.at(0);
}