// Conditionally initialized `var G = globalThis` inside an array wrapper injects `es.array.of`
// independently of array-pattern syntax's `es.array.from`.
export function arrayWrapper(flag) {
  if (flag) { var G = globalThis; }
  const [{ Array: { of } }] = [G];
  return of(4);
}
