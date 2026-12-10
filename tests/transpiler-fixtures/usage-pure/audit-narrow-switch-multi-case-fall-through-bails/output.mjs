import _includes from "@core-js/pure/actual/instance/includes";
// Multi-step switch fall-through: mutation lives two cases back (`case "number"` -> empty
// `case "boolean"` -> `case "string"`). Without the mutation, `x: string | string[]` narrows to
// `string` (`_includesMaybeString`); walking all fall-through predecessors bails to generic `_includes`.
function probe(arg: string | string[]) {
  let x: string | string[] = arg;
  switch (typeof x) {
    case "number":
      x = ["a", "b"];
    case "boolean":
    case "string":
      return _includes(x).call(x, "a");
  }
  return false;
}
probe("hi");