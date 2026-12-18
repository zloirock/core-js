import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Set from "@core-js/pure/actual/set/constructor";
// Replacing the assignment must keep it in the true arm. On the other
// path the unassigned constructor still throws at the static read.
function read(flag) {
  let M, S;
  flag ? (M = _Map, S = _Set, _globalThis) : 0;
  return (M === _Map ? _Map$groupBy : M.groupBy.bind(M))([7], value => value);
}