// `x: number[][]` narrows `x` to Array: `.flat()` and `.at(0)` emit only array modules (no `es.string.at`).
function foo(x: number[][]) {
  x.flat();
  x.at(0);
}
