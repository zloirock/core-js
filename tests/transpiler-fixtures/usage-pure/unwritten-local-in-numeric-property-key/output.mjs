import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// Adding a number to an unwritten local selects the NaN property of the container.
// The Map behind that property needs its groupBy method in a fresh realm.
let key;
const owners = {
  NaN: _Map,
  undefined2: Object
};
export const group = _Map$groupBy([7], Boolean).get(true);