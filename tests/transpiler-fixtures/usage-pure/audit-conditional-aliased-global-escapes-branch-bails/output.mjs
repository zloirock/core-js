import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// Direct constructor alias `var O = Object` assigned only inside `if (c)` and used outside emits a
// runtime identity guard `(O === Object ? _Object$fromEntries : O.fromEntries.bind(O))`, preserving
// the native TypeError when `c` is falsy.
function f() {
  if (c) {
    var O = Object;
  }
  (O === Object ? _Object$fromEntries : O.fromEntries.bind(O))([['a', 1]]);
}