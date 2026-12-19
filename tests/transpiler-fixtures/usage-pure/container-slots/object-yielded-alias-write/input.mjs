// A yielded container reaches a loop binding that writes its constructor slot (`y.k = Map`),
// requiring a runtime identity guard for `groupBy` and widening `_Map` to the full namespace.
const escapedByYieldedArgument = (function () {
  function * hand(value) { yield value; }
  const yieldBox = { k: Object };
  for (const y of hand(yieldBox)) y.k = Map;
  const { k: { groupBy } } = yieldBox;
  return groupBy;
})();
export { escapedByYieldedArgument };
