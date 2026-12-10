// SE-wrapped proxy-global chains with non-pure web constructors collapse `.self` to `_self` and
// `.window` to `_globalThis` while preserving the buried call effect.
let log = [];
function eff(tag) {
  log.push(tag);
  return tag;
}
const ctorRead = (eff('a'), globalThis.self).Headers;
const protoMethod = (eff('b'), globalThis.self).Element.prototype.remove;
const optionalProto = (eff('c'), globalThis.window).Range?.prototype?.cloneRange;
export { ctorRead, protoMethod, optionalProto, log };
