// The initialized key installs the patch on Array.from. The other branch writes to
// Array.undefined, so the required call uses its ponyfill if from is absent.
// Map.groupBy remains independent of either write.
const flag = Date.now() % 2;
if (flag) var key = "from";
Array[key] = function () { return []; };
Array.from([1, 2, 3]);
Map.groupBy([1], x => x);
