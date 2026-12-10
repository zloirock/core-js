// Ordering the static property before the computed `Symbol.iterator` property keeps both
// re-keyed extractions intact in the anchored residual.
const { Object: { fromEntries: fe5 }, Map: { [Symbol.iterator]: e } } = globalThis;
fe5(w);
e;
