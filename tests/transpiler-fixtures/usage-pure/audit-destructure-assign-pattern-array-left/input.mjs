// AssignmentPattern wraps an ArrayPattern at the LHS of a function param whose element
// has an AssignmentPattern defaulting to `Array`: the static destructure `{ from } = Array`
// extracts `_Array$from`, while `rotateMap`'s default rewrites `new _Map()`.
function takeArr([{ from } = Array] = []) {
  return from([1]);
}
function rotateMap({ size, has, get } = new Map()) {
  return [size, has(1), get(2)];
}
export { takeArr, rotateMap };
