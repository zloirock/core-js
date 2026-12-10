// Reassigning a container slot via a `catch` alias (`caught.k = Map`) injects both
// `es.object.group-by` and `es.map.group-by`.
const escapedByThrow = (function () {
  const thrownBox = { k: Object };
  try { throw thrownBox; } catch (caught) { caught.k = Map; }
  const { k: { groupBy: viaThrow } } = thrownBox;
  return viaThrow;
})();
export { escapedByThrow };
