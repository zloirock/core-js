// A nested leaf with siblings captures its inner receiver once. A bare stable root
// reads an outer sibling directly without capturing the root while keeping property order.
const box = { y: [1, [2]], keep: 3 };
const deep = { a: { b: [1, [2]] } };
const leafSiblings = (function () {
  const { y: { at, other } } = box;
  return [at, other];
})();
const hostSibling = (function () {
  const { y: { at, other }, keep } = box;
  return [at, other, keep];
})();
const twoHops = (function () {
  const { a: { b: { at, other } } } = deep;
  return [at, other];
})();
export { leafSiblings, hostSibling, twoHops };
