// SE-wrapped proxy-global receivers collapse `.self` onto `_self`, bare `globalThis` onto
// `_globalThis`, and optional `globalThis.window?.` into a guarded `_globalThis.window` test.
let log = [];
function eff(tag) {
  log.push(tag);
}
const nonOpt = (eff('a'), globalThis.self).Array.prototype.flat.call([1, [2]]);
const optInst = (eff('b'), globalThis.self)?.Array.prototype.includes.call([1], 1);
const optId = (eff('c'), globalThis)?.Array.prototype.at.call([3, 4], 0);
const optWin = (eff('d'), globalThis.window)?.Array.prototype.flatMap.call([1], x => [x]);
export { nonOpt, optInst, optId, optWin, log };
