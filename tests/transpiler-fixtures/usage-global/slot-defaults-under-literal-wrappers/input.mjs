// In usage-global, locks the combined module set for `globalThis`, `Map`, `Array.from`, and
// `Array.of` (the direct and nested `w.Array.from` reads share a single `es.array.from` import).
function defaultKeepsGuard() {
  const { w: { Map: dfMap = null }, z } = { w: globalThis, z: 1 };
  const { Array: { from: dfFrom = null } } = globalThis;
  const [{ of: dfOf = null }, y] = [Array, 2];
  const { w: { Array: { from: dfDeep = null } } } = { w: globalThis };
  return [dfMap, z, dfFrom, dfOf, y, dfDeep];
}
export default [defaultKeepsGuard()];
