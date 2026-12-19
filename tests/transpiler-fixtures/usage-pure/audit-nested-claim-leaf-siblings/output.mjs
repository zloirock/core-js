import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// A nested leaf with siblings captures its inner receiver once. A bare stable root
// reads an outer sibling directly without capturing the root while keeping property order.
const box = {
  y: [1, [2]],
  keep: 3
};
const deep = {
  a: {
    b: [1, [2]]
  }
};
const leafSiblings = function () {
  const {
      y: _ref
    } = box,
    at = _atMaybeArray(_ref),
    {
      other
    } = _ref;
  return [at, other];
}();
const hostSibling = function () {
  const {
      y: _ref2
    } = box,
    at = _atMaybeArray(_ref2),
    {
      other
    } = _ref2,
    {
      keep
    } = box;
  return [at, other, keep];
}();
const twoHops = function () {
  const {
      a: {
        b: _ref3
      }
    } = deep,
    at = _atMaybeArray(_ref3),
    {
      other
    } = _ref3;
  return [at, other];
}();
export { leafSiblings, hostSibling, twoHops };