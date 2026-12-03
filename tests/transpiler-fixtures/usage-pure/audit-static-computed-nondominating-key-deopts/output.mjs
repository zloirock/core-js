import _Array$from from "@core-js/pure/actual/array/from";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
var _Array$fromWritten;
// The initialized key installs the patch on Array.from. The other branch writes to
// Array.undefined, so the required call uses its ponyfill if from is absent.
// Map.groupBy remains independent of either write.
const flag = Date.now() % 2;
if (flag) var key = "from";
Array[key] = function () {
  return [];
}, key === "from" && (_Array$fromWritten = true);
(!_Array$fromWritten ? {
  from: _Array$from.bind(Array)
} : Array).from([1, 2, 3]);
_Map$groupBy([1], x => x);