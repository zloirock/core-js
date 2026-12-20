// A default on the `W` property of a destructured parameter holding a flat undecided selection
// (`c ? Map : Object`) mirrors `groupBy` per arm; on `W` under a `= {}` parameter default,
// `c ? { C: Array } : { C: Iterator }` leaves `Array` native (no `array/from`) and substitutes `Iterator`.
export function viaParameter({ W: { groupBy } = c ? Map : Object }) {
  return groupBy;
}
export function viaLevel({ W: { C: { from } } = c ? { C: Array } : { C: Iterator } } = {}) {
  return from;
}
