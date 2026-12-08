import _Iterator from "@core-js/pure/actual/iterator";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
// A default on the `W` property of a destructured parameter holding a flat undecided selection
// (`c ? Map : Object`) mirrors `groupBy` per arm; on `W` under a `= {}` parameter default,
// `c ? { C: Array } : { C: Iterator }` leaves `Array` native (no `array/from`) and substitutes `Iterator`.
export function viaParameter({
  W: {
    groupBy
  } = c ? {
    groupBy: _Map$groupBy
  } : {
    groupBy: _Object$groupBy
  }
}) {
  return groupBy;
}
export function viaLevel({
  W: {
    C: {
      from
    }
  } = c ? {
    C: Array
  } : {
    C: _Iterator
  }
} = {}) {
  return from;
}