// `targets: { esmodules: true }` filter - three-level demo:
// - `Math.tanh` (ES6, Chrome 48+): fully in baseline -> stays bare
// - `Math.hypot` (ES6): buggy in Chrome < 78 -> pure import
// - `Math.sumPrecise` (ES2026, Chrome 158+): post-baseline -> pure import
Math.tanh(0.5);
Math.hypot(3, 4);
Math.sumPrecise([1, 2, 3]);
