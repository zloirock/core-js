// SE-wrapped proxy-global chains ending in `.self` or `.self.window` collapse onto `_self` while
// preserving the prefix effect ahead of it (`(eff('a'), _self).Array.prototype`).
let log = [];
function eff(tag) {
  log.push(tag);
  return tag;
}
const callInst = (eff('a'), globalThis.self).Array.prototype.flat.call([1, [2]]);
const prefixRoot = (eff('b'), globalThis).self.Array.prototype.includes.call([1], 1);
const { flatMap } = (eff('c'), globalThis.self).Array.prototype;
const doubleHop = (eff('d'), globalThis.self.window).Array.prototype.at.call([5, 6], 0);
export { callInst, prefixRoot, flatMap, doubleHop, log };
