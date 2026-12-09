// A write rooted at a call opens the file mutation gate only for the key it writes (`groupBy`):
// `Map.groupBy` stays open, while an unrelated static (`Array.from`) keeps its array return type.
const xs = [];
function realm() {
  return globalThis;
}
realm().Map.groupBy = patch;
Array.from(xs).at(0);
Map.groupBy(xs, it => it);
