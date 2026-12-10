// Usage-global keeps the destructure text verbatim and still injects `es.array.of` through an
// effectful IIFE inside an array wrapper (not masked by array-pattern's `es.array.from`).
let calls = 0;
const [{
  of
}] = [(() => {
  calls++;
  return Array;
})()];
