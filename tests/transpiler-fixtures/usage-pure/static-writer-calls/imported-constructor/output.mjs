import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// The local writer changes the imported Map. The independent global Map still needs its own groupBy.
import M from '@core-js/pure/actual/map/constructor';
function put(C) {
  C.groupBy = () => 81;
}
put(M);
export const result = [M.groupBy('a', String), _Map$groupBy('b', String)];