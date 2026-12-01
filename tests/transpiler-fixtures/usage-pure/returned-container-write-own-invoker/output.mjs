import _Map from "@core-js/pure/actual/map";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// The private own call method forwards box without running swap.
// Its sole caller exposes only Object.groupBy, not the Object namespace.
swap.call = (receiver, box) => box;
function swap(box) {
  box.M = _Map;
  return box;
}
use((swap.call(null, {
  M: Object
}), _Object$groupBy)([1, 2], x => x % 2));