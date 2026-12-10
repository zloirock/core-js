var _Array$from = require("@core-js/pure/actual/array/from");
// Web-legacy sloppy `if (cond) function f() {...}` form: function declaration in a single-statement
// IfStatement consequent slot stays unwrapped while inner static usage `Array.from` rewrites to `_Array$from`.
if (true) function f() {
  _Array$from([1, 2]);
}
f();