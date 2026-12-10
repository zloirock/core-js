// An effectful ternary selecting pristine proxy roots folds onto the ponyfill constructor while
// keeping the test side effect, so `new WeakSet()` shares the same ponyfill binding.
let ticks = 0;
(ticks++ ? globalThis : self).WeakSet.prototype;
const r6 = new WeakSet();
export { r6, ticks };
