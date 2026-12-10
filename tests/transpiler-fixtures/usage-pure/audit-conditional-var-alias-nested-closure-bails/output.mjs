import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// Conditional `var M = Object` captured by a nested closure emits a runtime identity guard
// `(M === Object ? _Object$fromEntries : M.fromEntries.bind(M))`, preserving the TypeError when `c` is falsy.
function f(c) {
  if (c) var M = Object;
  return () => (M === Object ? _Object$fromEntries : M.fromEntries.bind(M))([['a', 1]]);
}