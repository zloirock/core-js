// A binding taken off a ternary, member selection, sequence tail, or reachable logical fallback
// propagates constructor writes (`Map`, `Promise`, `Symbol`, `URL`) to each reachable container.
const first = { inner: { C: Object } };
const second = { inner: { C: Object } };
const { inner: viaPattern } = flag ? first : second;
viaPattern.C = Map;
export const grouped = first.inner.C.groupBy([1], x => x);
const left = { inner: { C: Object } };
const right = { inner: { C: Object } };
const viaMember = (flag ? left : right).inner;
viaMember.C = Promise;
export const settled = left.inner.C.allSettled([]);
const tail = { inner: { C: Object } };
const viaSequence = (log(), tail).inner;
viaSequence.C = Symbol;
export const registered = tail.inner.C.for('a');
const kept = { inner: { C: Object } };
const spare = { inner: { C: Object } };
const { inner: viaFallback } = (flag ? kept : null) || spare;
viaFallback.C = URL;
export const valid = spare.inner.C.canParse('a:b');
