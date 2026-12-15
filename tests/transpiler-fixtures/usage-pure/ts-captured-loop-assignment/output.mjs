import _at from "@core-js/pure/actual/instance/at";
// The assignment stores the closure in replace. Only the loop head writes
// to value, whose annotation leaves its type open. The at call needs to
// handle the string from the loop as well as the initial array.
export function first() {
  var _ref;
  let value: any = ['initial'];
  let replace;
  replace = () => {
    for (value as any of ['abc']) {}
  };
  replace();
  return _at(_ref = value).call(_ref, 0);
}