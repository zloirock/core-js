// Each `for-of` over a mixed literal injects `es.array.of` independently of `for-of`'s `es.array.from`.
export function read() {
  const seen = [];
  for (var { of } of [Array, { of: 'mine' }]) seen.push(typeof of);
  for (let { of } of [{ of: 'first' }, Array]) seen.push(typeof of);
  for (const { of } of [Array, { of: undefined }]) seen.push(typeof of);
  return seen;
}
