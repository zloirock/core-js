// Reassigning a container slot through a wrapper object (`wrapAround.ref.k = Map`) injects both
// `es.object.group-by` and `es.map.group-by`.
const escapedByWrapperLiteral = (function () {
  const wrappedBox = { k: Object };
  const wrapAround = { ref: wrappedBox };
  wrapAround.ref.k = Map;
  const { k: { groupBy } } = wrappedBox;
  return groupBy;
})();
export { escapedByWrapperLiteral };
