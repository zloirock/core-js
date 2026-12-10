import _Math$hypot from "@core-js/pure/actual/math/hypot";
import _Math$sumPrecise from "@core-js/pure/actual/math/sum-precise";
// `targets: { esmodules: true }` filter - three-level demo:
// - `Math.tanh` (ES6, Chrome 48+): fully in baseline -> stays bare
// - `Math.hypot` (ES6): buggy in Chrome < 78 -> pure import
// - `Math.sumPrecise` (ES2026, Chrome 158+): post-baseline -> pure import
Math.tanh(0.5);
_Math$hypot(3, 4);
_Math$sumPrecise([1, 2, 3]);