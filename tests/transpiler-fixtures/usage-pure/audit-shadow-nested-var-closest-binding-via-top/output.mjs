import _Map from "@core-js/pure/actual/map";
// A nested-block `var M` inside `viaShadow` overrides the outer destructured `Map` alias locally
// while the outer `viaTop` read still uses the outer `Map` constructor binding.
var M = _Map;
export const viaTop = M.groupBy(['a'], x => x);
function viaShadow() {
  {
    var M = {
      groupBy() {
        return 'user';
      }
    };
  }
  return M.groupBy(['b'], x => x);
}
export const u = viaShadow();
export { M };