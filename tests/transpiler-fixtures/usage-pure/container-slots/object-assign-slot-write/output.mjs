import _Map from "@core-js/pure/actual/map";
import _Object$assign from "@core-js/pure/actual/object/assign";
// Object.assign receives the container and may replace its constructor slot before the read.
const assignedViaObjectAssign = function () {
  const merged = {
    k: Object
  };
  _Object$assign(merged, {
    k: _Map
  });
  const {
    k: {
      groupBy
    }
  } = merged;
  return groupBy;
}();
export { assignedViaObjectAssign };