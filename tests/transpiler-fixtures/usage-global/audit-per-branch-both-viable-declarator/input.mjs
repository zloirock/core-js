// Usage-global ternary destructure in a variable declarator (`cond ? Array : Iterator`)
// injects both `es.array.from` and `es.iterator.from`.
const { from: g1 } = cond ? Array : Iterator;
export { g1 };
