// An empty argument element selects the nested `= Array` default and injects `es.array.of`
// independently of array-pattern's `es.array.from`.
function f([{ of, [(effect(), 'unknown')]: x } = Array]) {
  return [of, x];
}
f([void 0]);
