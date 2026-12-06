import _Map from "@core-js/pure/actual/map";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// The spread supplies Object for the groupBy call. Exporting the owner keeps Map's static methods available.
const tail = [Object, Object];
const [, Owner] = [...tail, _Map];
export { Owner };
export const groups = _Map$groupBy.call.call(Owner === _Map ? _Map$groupBy : Owner === Object ? _Object$groupBy : Owner.groupBy, Owner, [7], Boolean);