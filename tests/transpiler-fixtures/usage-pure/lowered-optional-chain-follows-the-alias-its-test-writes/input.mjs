// `?.`-lowered input (a transpiler ran before this plugin): the optional chain arrives as a ternary whose
// TEST assigns a synthetic alias, and the read past the guard follows that write - plain, chained, in the
// strict spelling, window-valued, beside an effect or as a `??=` over a binding still unset, in any host -
// so claims and typed dispatch light up exactly like the unlowered spelling
var _a, _g, _k, _n, _q, _s, _w;
let e = 0, g, v, w;
export const simple = (_g = globalThis) == null ? void 0 : _g.self.Set.name;
export const instanceTail = (_a = globalThis) == null ? void 0 : _a.self.Array.prototype.at.name;
export const keptAssign = (_k = g = globalThis) == null ? void 0 : _k.self.Map.name;
export const logicalAssignOverUnset = (_n ??= globalThis) == null ? void 0 : _n.self.Proxy.name;
export const seBesideWrite = (e++, _q = globalThis) == null ? void 0 : _q.self.Reflect.ownKeys.name;
export const strictSpec = (_s = w = globalThis) === null || _s === void 0 ? void 0 : _s.self.Promise.name;
export const windowValued = (_w = v = globalThis.window) == null ? void 0 : _w.self.Set.name;
export function ifTestHosted() {
  var _t;
  if ((_t = globalThis) == null ? void 0 : _t.self.Symbol.name) return 1;
  return 2;
}
export function returnHosted() {
  var _r;
  return (_r = globalThis) == null ? void 0 : _r.self.WeakMap.name;
}
