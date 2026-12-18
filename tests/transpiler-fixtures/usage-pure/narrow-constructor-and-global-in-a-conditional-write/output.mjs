import _globalThis from "@core-js/pure/actual/global-this";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// The skipped writes leave the constructor-only import without groupBy.
// Supply Map.groupBy for this call even though the same wrapper also
// receives the global object.
import C from '@core-js/pure/actual/map/constructor';
function put(target, enabled) {
  (enabled ? target : {}).groupBy = () => 'custom';
}
put(_globalThis, false);
put(C, false);
export const r = _Map$groupBy([1], value => value).get(1)[0] ?? 2;