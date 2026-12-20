import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map";
// A later unknown computed key can override the paired `w` slot; declaration and assignment both
// read the actual slot once and guard `Map` on `_ref === _globalThis`.
const other = {};
function keptByUnnameableKey(key) {
  var _ref2;
  const {
      w: _ref
    } = {
      w: _globalThis,
      [key]: other
    },
    keptDecl = _ref === _globalThis ? _Map : _ref.Map;
  let keptAssign;
  ({
    w: _ref2
  } = {
    w: _globalThis,
    [key]: other
  }), keptAssign = _ref2 === _globalThis ? _Map : _ref2.Map;
  return [keptDecl, keptAssign];
}
export default [keptByUnnameableKey('q')];