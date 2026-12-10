import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// Const-identifier computed key FIRST in a param-default destructure (`{ [k]: z, from, of }`):
// emits a lazy getter `get [k]() { return Array[k]; }` ahead of `from: _Array$from, of: _Array$of`.
const k = "z";
function f({
  [k]: z,
  from,
  of
} = (Array, {
  get [k]() {
    return Array[k];
  },
  from: _Array$from,
  of: _Array$of
})) {
  return [from, of, z];
}
f();