import _Map from "@core-js/pure/actual/map";
import _Promise from "@core-js/pure/actual/promise";
// Each loop head holds a known constructor. Its fallback can be dropped, and the native pattern reads groupBy
// or try from that constructor.
for (const M of [_Map]) {
  const [{
    groupBy
  }, count] = [M, 1];
  use(groupBy, count);
}
for (const P of [_Promise]) {
  const [{
    try: attempt
  }] = [P];
  use(attempt);
}