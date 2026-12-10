import _includes from "@core-js/pure/actual/instance/includes";
// Switch fall-through guard: `case "number": x = ["a", "b"]; case "string": return x.includes("a");`
// Without the preceding reassignment, `x: string | string[]` narrows to `string` (`_includesMaybeString`);
// the fall-through mutation invalidates the narrow and forces generic `_includes`.
function probe(arg: string | string[]) {
  let x: string | string[] = arg;
  switch (typeof x) {
    case "number":
      x = ["a", "b"];
    case "string":
      return _includes(x).call(x, "a");
  }
  return false;
}
probe("hi");