import _Map from "@core-js/pure/actual/map";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// A yielded container reaches a loop binding that writes its constructor slot (`y.k = Map`),
// requiring a runtime identity guard for `groupBy` and widening `_Map` to the full namespace.
const escapedByYieldedArgument = function () {
  function* hand(value) {
    yield value;
  }
  const yieldBox = {
    k: Object
  };
  for (const y of hand(yieldBox)) y.k = _Map;
  const {
      k: _ref
    } = yieldBox,
    groupBy = _ref === Object ? _Object$groupBy : _ref.groupBy;
  return groupBy;
}();
export { escapedByYieldedArgument };