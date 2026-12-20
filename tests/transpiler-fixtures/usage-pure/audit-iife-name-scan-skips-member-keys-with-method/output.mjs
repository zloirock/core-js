import _Array$from from "@core-js/pure/actual/array/from";
// Named function expression `function f({ from, ...rest } = Array)` whose body defines a class
// method also named `f()`: the method key is not a recursive call to the NFE binding `f`, so
// the IIFE peels, renames `from: _unused` in the rest parameter, and emits `let from = _Array$from`.
const withMethod = function f({
  from: _unused,
  ...rest
} = Array) {
  let from = _Array$from;
  class C {
    f() {}
  }
  return [from, rest, C];
}();
export { withMethod };