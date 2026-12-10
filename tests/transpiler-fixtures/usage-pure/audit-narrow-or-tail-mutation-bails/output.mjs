import _includes from "@core-js/pure/actual/instance/includes";
// `||` test-tail mutation: when `typeof x !== "string"` is false (`x` is string), the RHS
// `(x = [1, 2, 3], false)` mutates `x` to an array and evaluates false, so execution enters the
// `else` branch (the `if` consequent is empty). The RHS mutation invalidates the string narrow
// and keeps `x.includes(1)` on generic `_includes`.
let x: string | number[] = "hi";
if (typeof x !== "string" || (x = [1, 2, 3], false)) {
  // empty consequent
} else {
  _includes(x).call(x, 1);
}