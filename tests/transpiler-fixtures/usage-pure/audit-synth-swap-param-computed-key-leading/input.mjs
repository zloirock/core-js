// Const-identifier computed key FIRST in a param-default destructure (`{ [k]: z, from, of }`):
// emits a lazy getter `get [k]() { return Array[k]; }` ahead of `from: _Array$from, of: _Array$of`.
const k = "z";
function f({ [k]: z, from, of } = Array) { return [from, of, z]; }
f();
