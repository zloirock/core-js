// Const-identifier computed key in the MIDDLE of a param-default destructure (`{ from, [k]: z, of }`):
// emits a lazy getter `get [k]() { return Array[k]; }` in source order between `from` and `of`.
const k = "z";
function f({ from, [k]: z, of } = Array) { return [from, of, z]; }
f();
