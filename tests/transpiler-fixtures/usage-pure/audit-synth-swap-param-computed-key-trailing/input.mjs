// Const-identifier computed key LAST in a param-default destructure (`{ from, of, [k]: z }`):
// emits a lazy getter `get [k]() { return Array[k]; }` after `from` and `of`.
const k = "z";
function f({ from, of, [k]: z } = Array) { return [from, of, z]; }
f();
