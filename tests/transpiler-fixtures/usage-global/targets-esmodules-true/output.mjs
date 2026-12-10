import "core-js/modules/es.math.hypot";
import "core-js/modules/es.math.sum-precise";
// `targets: { esmodules: true }` filter - three-level demo:
// - `Math.tanh` (ES6, Chrome 48+): fully in ESM baseline -> skipped
// - `Math.hypot` (ES6): buggy in Chrome < 78, below ESM baseline -> polyfilled
// - `Math.sumPrecise` (ES2026, Chrome 158+): post-baseline -> polyfilled
Math.tanh(0.5);
Math.hypot(3, 4);
Math.sumPrecise([1, 2, 3]);