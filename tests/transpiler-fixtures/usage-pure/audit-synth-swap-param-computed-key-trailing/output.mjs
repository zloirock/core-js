import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// Const-identifier computed key LAST in a param-default destructure (`{ from, of, [k]: z }`):
// emits a lazy getter `get [k]() { return Array[k]; }` after `from` and `of`.
const k = "z";
function f({
  from,
  of,
  [k]: z
} = (Array, {
  from: _Array$from,
  of: _Array$of,
  get [k]() {
    return Array[k];
  }
})) {
  return [from, of, z];
}
f();