// Assignment-form destructuring with a static property and computed `Symbol.asyncIterator` key
// re-keys both slots cleanly in the anchored residual.
let f2, g2;
({ Object: { fromEntries: g2 }, Set: { [Symbol.asyncIterator]: f2 } } = globalThis);
g2(v);
f2;
