// Native properties retain their source position between independent positional reads.
// Distinct methods keep both flat reads and the nested read independently observable.
export function read(rows) {
  const [{ at: first, other, find: second, includes }] = rows;
  return [first, other, second, includes];
}
export function nested(rows) {
  const [{ y: { other, findLast } }] = rows;
  return [other, findLast];
}
