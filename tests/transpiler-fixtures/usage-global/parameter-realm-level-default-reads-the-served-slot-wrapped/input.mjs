// An array-wrapped `[globalThis]` parameter default serves `Promise.all` and keeps `= Error` live.
export function wrapped([{ Promise: { all } = Error }] = [globalThis]) {
  return all;
}
