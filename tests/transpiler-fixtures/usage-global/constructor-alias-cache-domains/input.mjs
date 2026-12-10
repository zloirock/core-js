// Ordinary (`box.x`) and guarded (`C`) alias reads use disjoint constructors/statics
// (`Map.groupBy`, `Object.fromEntries`) so both `in` checks are independently observable.
function read(flag) {
  const { Map: M, Object: O } = globalThis;
  const box = { x: flag ? M : Math };
  const first = 'groupBy' in box.x;
  let C = O;
  if (flag) C = Math;
  return [first, 'fromEntries' in C];
}
export const result = [read(true), read(false)];
