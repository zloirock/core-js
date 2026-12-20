import "core-js/modules/es.global-this";
// The local pure import stays independent of the global Map.
// The optional call falls back when the import lacks groupBy.
import C from '@core-js/pure/actual/map/constructor';
function put(target, enabled) {
  (enabled ? target : {}).groupBy = () => 'custom';
}
put(globalThis, false);
put(C, false);
export const r = C.groupBy?.([1], value => value).get(1)[0] ?? 2;