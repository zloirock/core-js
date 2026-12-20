// When the branch runs, check the captured constructor before using
// the Array.from polyfill. Otherwise destructuring undefined must throw.
export function nestedPattern(flag) {
  if (flag) { var G = globalThis; }
  const { Array: { from } } = G;
  return from([2]);
}
