// Reassigning a container slot via a `for-of` alias (`x.k = Map`) injects both
// `es.object.group-by` and `es.map.group-by`.
const escapedByForOfHead = (function () {
  const loopBox = { k: Object };
  for (const x of [loopBox]) x.k = Map;
  const { k: { groupBy } } = loopBox;
  return groupBy;
})();
export { escapedByForOfHead };
