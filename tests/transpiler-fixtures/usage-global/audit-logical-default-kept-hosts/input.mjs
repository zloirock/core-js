// Realm logical defaults claim only read positions (`Array` write and `Number` delete inject no
// static modules); shadowed `self` reads `Map.groupBy` without `es.map.*`, while `global.Symbol` reads.
(self ?? {}).Array = 1;
delete (self ?? {}).Number;
export function viaShadow(self) {
  return (self ?? { Map: { groupBy: 0 } }).Map.groupBy;
}
export const viaGlobal = (global ?? {}).Symbol;
