// A later unknown computed key can override the paired `w` slot; declaration and assignment both
// read the actual slot once and guard `Map` on `_ref === _globalThis`.
const other = {};
function keptByUnnameableKey(key) {
  const { w: { Map: keptDecl } } = { w: globalThis, [key]: other };
  let keptAssign;
  ({ w: { Map: keptAssign } } = { w: globalThis, [key]: other });
  return [keptDecl, keptAssign];
}
export default [keptByUnnameableKey('q')];
