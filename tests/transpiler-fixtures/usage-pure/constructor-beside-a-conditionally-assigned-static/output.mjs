import _globalThis from "@core-js/pure/actual/global-this";
import _values from "@core-js/pure/actual/instance/values";
import _Map from "@core-js/pure/actual/map";
// Keep Map.groupBy available beside Object.values. Unlike a declaration,
// this assignment still misses the static Object.values polyfill.
let g;
try {
  g = _globalThis;
} catch {}
let values, groupBy;
values = _values(g.Object);
({
  groupBy
} = g === _globalThis ? _Map : g.Map);
use(values, groupBy);