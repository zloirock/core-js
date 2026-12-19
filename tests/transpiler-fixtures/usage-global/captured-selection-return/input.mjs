// Returning `{ resolve } = shim || Promise` exposes `Promise`, so usage-global loads the full
// Promise namespace (the pure twin locks preserving the chosen receiver alongside `{ resolve }`).
export function read(shim) {
  let resolve;
  function capture() { return { resolve } = shim || Promise; }
  return [capture(), resolve];
}
