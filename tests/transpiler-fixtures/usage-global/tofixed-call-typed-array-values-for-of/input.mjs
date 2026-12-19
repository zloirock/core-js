// `for-of` over `Int32Array#values()` narrows element `n` to number, so `n.at(0)` injects no array/string polyfill.
for (const n of new Int32Array(10).values()) {
  n.toFixed(2);
  n.at(0);
}
