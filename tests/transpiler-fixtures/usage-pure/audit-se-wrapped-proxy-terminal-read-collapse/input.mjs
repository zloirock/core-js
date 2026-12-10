// SE-wrapped proxy-global chains in terminal read positions collapse `.self` to `_self` (or
// whole-swap `_Error` for pure constructors) and `.window` to `_globalThis`.
let log = [];
function eff(tag) {
  log.push(tag);
  return tag;
}
const bareStatic = (eff('a'), globalThis.self).Array;
const nonGlobal = (eff('b'), globalThis.self).customProp;
const windowHop = (eff('c'), globalThis.window).String;
class Extended extends (eff('d'), globalThis.self).Error {}
export { bareStatic, nonGlobal, windowHop, Extended, log };
