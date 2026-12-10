import _Array$from from "@core-js/pure/actual/array/from";
import _Map from "@core-js/pure/actual/map/constructor";
// AssignmentPattern wraps an ArrayPattern at the LHS of a function param whose element
// has an AssignmentPattern defaulting to `Array`: the static destructure `{ from } = Array`
// extracts `_Array$from`, while `rotateMap`'s default rewrites `new _Map()`.
function takeArr([{
  from
} = {
  from: _Array$from
}] = []) {
  return from([1]);
}
function rotateMap({
  size,
  has,
  get
} = new _Map()) {
  return [size, has(1), get(2)];
}
export { takeArr, rotateMap };