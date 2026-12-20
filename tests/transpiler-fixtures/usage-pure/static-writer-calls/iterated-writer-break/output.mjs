import _Map from "@core-js/pure/actual/map";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// Only Map receives the installation before the loop exits.
const constructors = [_Map, Object];
for (const C of constructors) {
  C.groupBy = () => 41;
  break;
}
export const result = [_Map.groupBy(), _Object$groupBy('a', String).a[0]];