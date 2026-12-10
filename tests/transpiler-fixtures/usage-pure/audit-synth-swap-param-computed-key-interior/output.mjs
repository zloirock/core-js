import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// Const-identifier computed key in the MIDDLE of a param-default destructure (`{ from, [k]: z, of }`):
// emits a lazy getter `get [k]() { return Array[k]; }` in source order between `from` and `of`.
const k = "z";
function f({
  from,
  [k]: z,
  of
} = (Array, {
  from: _Array$from,
  get [k]() {
    return Array[k];
  },
  of: _Array$of
})) {
  return [from, of, z];
}
f();