// Reassigning a container slot through a wrapper object (`wrapAround.ref.k = Map`) replaces
// the initial `Object` entry so `groupBy` injects `es.map.group-by`.
const escapedByWrapperLiteral = (function () {
  const wrappedBox = { k: Object };
  const wrapAround = { ref: wrappedBox };
  wrapAround.ref.k = Map;
  const { k: { groupBy } } = wrappedBox;
  return groupBy;
})();
export { escapedByWrapperLiteral };
