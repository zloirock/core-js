// Web-legacy sloppy `if (cond) function f() {...}` form: function declaration in a single-statement
// IfStatement consequent slot stays unwrapped while inner static usage `Array.from` rewrites to `_Array$from`.
if (true) function f() { Array.from([1, 2]); }
f();
