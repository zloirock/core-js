// Usage-global ternary destructure in an assignment expression (`cond ? Array : Iterator`)
// injects both `es.array.from` and `es.iterator.from`.
let g2;
({ from: g2 } = cond ? Array : Iterator);
export { g2 };
