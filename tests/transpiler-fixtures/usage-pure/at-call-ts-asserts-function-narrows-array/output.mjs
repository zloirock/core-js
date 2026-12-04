import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// The assertion signature narrows the unknown value to an array before the at call.
function assertArray(x: unknown): asserts x is Array<string> {}
function foo(x: unknown) {
  assertArray(x);
  _atMaybeArray(x).call(x, 0);
}