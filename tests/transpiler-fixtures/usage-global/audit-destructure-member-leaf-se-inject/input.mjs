// Usage-global resolves `Array.of` through an effectful IIFE under a member hop inside an array
// wrapper and injects `es.array.of` independently of array-pattern syntax.
let calls = 0;
const [{
  of
}] = [(() => {
  calls++;
  return globalThis;
})().Array];
