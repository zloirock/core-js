// One positional plan retains native iteration and emits all selected reads in source order.
// Distinct methods across nested, header, and bodyless forms keep each form independently observable.
export function nested(rows) {
  const [[{ at }], , [{ includes }], ...tail] = rows;
  return [at, includes, tail];
}
export function header(rows) {
  for (const [{ find }, { findLast }] = rows;;) return [find, findLast];
}
export function bodyless(rows) {
  if (rows) var [{ flat }, { toReversed }] = rows;
  return [flat, toReversed];
}
