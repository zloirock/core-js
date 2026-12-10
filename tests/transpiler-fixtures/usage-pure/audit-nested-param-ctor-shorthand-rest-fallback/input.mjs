// Rest-bearing parameter with an omitted argument keeps `{ Array: { from }, Set: _unused, ...rest }
// = _globalThis` in the parameter list and extracts `let Set = _Set` into the function body.
function withRest({ Array: { from }, Set, ...rest } = globalThis) {
  return [from, Set, rest];
}
withRest();
