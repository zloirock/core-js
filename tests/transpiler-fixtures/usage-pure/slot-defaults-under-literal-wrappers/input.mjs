// Direct `{ Array: { from } } = globalThis` mirrors `Array.from` in usage-pure; nested reads under
// literal object or array wrappers (`w.Map`, `[Array]`, `w.Array.from`) stay native with their
// defaults (only `globalThis` itself substitutes).
function defaultKeepsGuard() {
  const { w: { Map: dfMap = null }, z } = { w: globalThis, z: 1 };
  const { Array: { from: dfFrom = null } } = globalThis;
  const [{ of: dfOf = null }, y] = [Array, 2];
  const { w: { Array: { from: dfDeep = null } } } = { w: globalThis };
  return [dfMap, z, dfFrom, dfOf, y, dfDeep];
}
export default [defaultKeepsGuard()];
