import _globalThis from "@core-js/pure/actual/global-this";
import _Set from "@core-js/pure/actual/set/constructor";
// Rest-bearing parameter with an omitted argument keeps `{ Array: { from }, Set: _unused, ...rest }
// = _globalThis` in the parameter list and extracts `let Set = _Set` into the function body.
function withRest({
  Array: {
    from
  },
  Set: _unused,
  ...rest
} = _globalThis) {
  let Set = _Set;
  return [from, Set, rest];
}
withRest();