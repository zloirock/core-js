// A constructor written through a nested selection or reachable logical fallback lands on every
// reachable container arm (`Map`, `Promise`, `Symbol`).
const a = { C: Object };
const b = { C: Object };
const c = { C: Object };
const picked = flag ? (other ? b : c) : a;
picked.C = Map;
export const grouped = b.C.groupBy([1], x => x);
const d = { C: Object };
const e = { C: Object };
const f = { C: Object };
const chosen = flag ? d : other ? e : f;
chosen.C = Promise;
export const settled = f.C.allSettled([]);
const g = { C: Object };
const h = { C: Object };
const i = { C: Object };
const fallen = flag ? g : ((other ? h : null) || i);
fallen.C = Symbol;
export const registered = i.C.for('a');
