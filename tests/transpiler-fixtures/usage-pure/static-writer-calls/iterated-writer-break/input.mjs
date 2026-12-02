// Only Map receives the installation before the loop exits.
const constructors = [Map, Object];
for (const C of constructors) {
  C.groupBy = () => 41;
  break;
}
export const result = [Map.groupBy(), Object.groupBy('a', String).a[0]];
