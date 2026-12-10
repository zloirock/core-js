// Usage-global ternary destructure in a parameter default where both branches resolve to known
// globals (`cond ? Array : Iterator`) injects both `es.array.from` and `es.iterator.from`.
function f({ from } = cond ? Array : Iterator) { return from; }
export { f };
